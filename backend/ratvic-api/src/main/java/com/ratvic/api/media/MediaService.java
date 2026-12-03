package com.ratvic.api.media;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ratvic.api.audit.AuditService;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.PageResponse;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.config.RatvicProperties;
import com.ratvic.api.media.MediaDtos.*;
import com.ratvic.api.media.MediaRepositories.AssetRepository;
import com.ratvic.api.media.MediaRepositories.VariantRepository;
import com.ratvic.api.security.AppUserPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

/**
 * Media library orchestration.
 *
 * <p>Invariants worth stating explicitly:
 * <ul>
 *   <li>The media id is stable. Replacing the bytes bumps {@code version} and writes new object
 *       keys, so every content reference keeps working while cached URLs change.</li>
 *   <li>Object keys embed org, media id, version and a content hash — immutable, therefore safe
 *       to serve with a one-year cache header.</li>
 *   <li>Binaries live only in object storage. PostgreSQL holds metadata, Redis holds a short
 *       lived view cache that is evicted on every write.</li>
 * </ul>
 */
@Service
public class MediaService {
    private static final Logger log = LoggerFactory.getLogger(MediaService.class);
    private static final Duration CACHE_TTL = Duration.ofMinutes(5);

    private final AssetRepository assets;
    private final VariantRepository variants;
    private final MediaStorage storage;
    private final ImagePipeline pipeline;
    private final AuditService audit;
    private final RatvicProperties properties;
    private final ObjectProvider<StringRedisTemplate> redisProvider;
    private final ObjectMapper objectMapper;

    public MediaService(AssetRepository assets, VariantRepository variants, MediaStorage storage,
                        ImagePipeline pipeline, AuditService audit, RatvicProperties properties,
                        ObjectProvider<StringRedisTemplate> redisProvider, ObjectMapper objectMapper) {
        this.assets = assets;
        this.variants = variants;
        this.storage = storage;
        this.pipeline = pipeline;
        this.audit = audit;
        this.properties = properties;
        this.redisProvider = redisProvider;
        this.objectMapper = objectMapper;
    }

    /* ------------------------------------------------------------------ upload */

    @Transactional
    public MediaView upload(MultipartFile file, MediaKind kind, String title, String altText, String folder,
                            CropRect crop, AppUserPrincipal principal) {
        UUID orgId = TenantContext.require();
        byte[] bytes = readAndValidate(file);
        String mime = detectMime(bytes);
        BufferedImage image = pipeline.decode(bytes);

        MediaAsset asset = new MediaAsset();
        asset.setOrgId(orgId);
        asset.setKind(kind == null ? MediaKind.GENERIC : kind);
        asset.setTitle(blankToDefault(title, "Untitled asset"));
        asset.setAltText(blankToDefault(altText, asset.getTitle()));
        asset.setFolder(blankToDefault(folder, "library"));
        asset.setMimeType(mime);
        asset.setSizeBytes(bytes.length);
        asset.setWidth(image.getWidth());
        asset.setHeight(image.getHeight());
        asset.setChecksum(sha256(bytes));
        asset.setCurrentVersion(1);
        asset.setOwnerUserId(principal.userId());
        MediaAsset saved = assets.save(asset);

        writeVariants(saved, bytes, image, crop, 1);
        audit.recordCurrent("media.uploaded", "media_asset", saved.getId(), saved.getTitle() + " (" + saved.getMimeType() + ")");
        evict(saved.getId());
        return toView(saved);
    }

    /* ----------------------------------------------------------------- replace */

    /**
     * Replaces the bytes behind an existing media id. The id and every content reference stay
     * the same; the version — and therefore the object keys and URLs — move forward, which is
     * what makes cached images update without a CDN purge.
     */
    @Transactional
    public MediaView replace(UUID mediaId, MultipartFile file, CropRect crop, AppUserPrincipal principal) {
        UUID orgId = TenantContext.require();
        MediaAsset asset = requireAsset(mediaId);
        byte[] bytes = readAndValidate(file);
        String mime = detectMime(bytes);
        BufferedImage image = pipeline.decode(bytes);

        List<MediaVariant> previous = variants.findByOrgIdAndMediaIdOrderByWidthAsc(orgId, mediaId);
        int nextVersion = asset.getCurrentVersion() + 1;

        asset.setMimeType(mime);
        asset.setSizeBytes(bytes.length);
        asset.setWidth(image.getWidth());
        asset.setHeight(image.getHeight());
        asset.setChecksum(sha256(bytes));
        asset.setCurrentVersion(nextVersion);
        asset.setStatus(MediaStatus.ACTIVE);
        assets.save(asset);

        writeVariants(asset, bytes, image, crop, nextVersion);

        // Old derivatives are removed only after the new ones are stored, so a failure leaves a
        // working version in place rather than a broken asset.
        for (MediaVariant variant : previous) {
            variants.delete(variant);
            storage.delete(variant.getObjectKey());
        }
        audit.recordCurrent("media.replaced", "media_asset", mediaId, "version " + nextVersion);
        evict(mediaId);
        return toView(asset);
    }

    /* ------------------------------------------------------------------ delete */

    @Transactional
    public void delete(UUID mediaId, AppUserPrincipal principal) {
        UUID orgId = TenantContext.require();
        MediaAsset asset = requireAsset(mediaId);
        for (MediaVariant variant : variants.findByOrgIdAndMediaIdOrderByWidthAsc(orgId, mediaId)) {
            variants.delete(variant);
            storage.delete(variant.getObjectKey());
        }
        asset.setStatus(MediaStatus.DELETED);
        assets.save(asset);
        audit.recordCurrent("media.deleted", "media_asset", mediaId, asset.getTitle());
        evict(mediaId);
    }

    /* ------------------------------------------------------------------- reads */

    public PageResponse<MediaView> list(int page, int size, MediaKind kind, String query) {
        UUID orgId = TenantContext.require();
        var pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        var result = query != null && !query.isBlank()
                ? assets.findByOrgIdAndStatusAndTitleContainingIgnoreCaseOrderByCreatedAtDesc(orgId, MediaStatus.ACTIVE, query.trim(), pageable)
                : kind != null
                    ? assets.findByOrgIdAndStatusAndKindOrderByCreatedAtDesc(orgId, MediaStatus.ACTIVE, kind, pageable)
                    : assets.findByOrgIdAndStatusOrderByCreatedAtDesc(orgId, MediaStatus.ACTIVE, pageable);
        return PageResponse.of(result, this::toView);
    }

    public MediaView get(UUID mediaId) {
        MediaView cached = readCache(mediaId);
        if (cached != null) return cached;
        MediaAsset asset = requireAsset(mediaId);
        MediaView view = toView(asset);
        writeCache(mediaId, view);
        return view;
    }

    public PresignResponse presign(UUID mediaId, String format, Integer width) {
        UUID orgId = TenantContext.require();
        requireAsset(mediaId);
        MediaVariantFormat wanted = format == null || format.isBlank()
                ? MediaVariantFormat.WEBP
                : MediaVariantFormat.valueOf(format.toUpperCase(Locale.ROOT));
        List<MediaVariant> all = variants.findByOrgIdAndMediaIdOrderByWidthAsc(orgId, mediaId);
        MediaVariant chosen = all.stream()
                .filter(v -> v.getFormat() == wanted)
                .filter(v -> width == null || v.getWidth() == width)
                .findFirst()
                .orElseThrow(() -> ApiException.notFound("Requested variant"));
        String cacheControl = properties.media().cacheControl();
        String url = storage.presignGet(chosen.getObjectKey(), Duration.ofSeconds(properties.media().presignTtlSeconds()), cacheControl);
        return new PresignResponse(url, Instant.now().plusSeconds(properties.media().presignTtlSeconds()), cacheControl);
    }

    public MediaCapabilities capabilities() {
        return new MediaCapabilities(pipeline.readableFormats(), pipeline.writableFormats(),
                properties.media().maxUploadBytes(), properties.media().widths(), storage.providerName());
    }

    /* ---------------------------------------------------------------- metadata */

    @Transactional
    public MediaView updateMetadata(UUID mediaId, UpdateMediaRequest request, AppUserPrincipal principal) {
        MediaAsset asset = requireAsset(mediaId);
        if (request.title() != null && !request.title().isBlank()) asset.setTitle(request.title().trim());
        if (request.altText() != null) asset.setAltText(request.altText().trim());
        if (request.folder() != null && !request.folder().isBlank()) asset.setFolder(request.folder().trim());
        assets.save(asset);
        audit.recordCurrent("media.metadata_updated", "media_asset", mediaId, asset.getTitle());
        evict(mediaId);
        return toView(asset);
    }

    /** Raw object bytes, used by the local provider's authenticated blob endpoint. */
    public byte[] readObject(String key) {
        return storage.get(key);
    }

    /* ----------------------------------------------------------------- helpers */

    private void writeVariants(MediaAsset asset, byte[] original, BufferedImage image, CropRect crop, int version) {
        UUID orgId = asset.getOrgId();
        UUID mediaId = asset.getId();
        String hash = asset.getChecksum().substring(0, 12);

        // Keep the original too: re-crops and future formats must not re-encode a lossy derivative.
        // On a small free bucket this can be switched off to save roughly one variant per image.
        if (properties.media().storeOriginal()) {
            String originalKey = key(orgId, mediaId, version, "original." + extensionFor(asset.getMimeType()));
            storage.put(originalKey, original, asset.getMimeType());
        }

        for (ImagePipeline.Generated generated : pipeline.generate(image, crop)) {
            String key = key(orgId, mediaId, version, hash + "-" + generated.width() + "."
                    + generated.format().writerFormat());
            storage.put(key, generated.bytes(), generated.format().contentType());

            MediaVariant variant = new MediaVariant();
            variant.setOrgId(orgId);
            variant.setMediaId(mediaId);
            variant.setVersion(version);
            variant.setFormat(generated.format());
            variant.setWidth(generated.width());
            variant.setHeight(generated.height());
            variant.setObjectKey(key);
            variant.setSizeBytes(generated.bytes().length);
            variant.setThumbnail(generated.thumbnail());
            variant.setChecksum(sha256(generated.bytes()));
            variants.save(variant);
        }
    }

    private static String key(UUID orgId, UUID mediaId, int version, String file) {
        return "media/" + orgId + "/" + mediaId + "/v" + version + "/" + file;
    }

    private MediaAsset requireAsset(UUID mediaId) {
        UUID orgId = TenantContext.require();
        MediaAsset asset = assets.findByIdAndOrgId(mediaId, orgId).orElseThrow(() -> ApiException.notFound("Media asset"));
        if (asset.getStatus() == MediaStatus.DELETED) throw ApiException.notFound("Media asset");
        return asset;
    }

    private MediaView toView(MediaAsset asset) {
        UUID orgId = asset.getOrgId();
        String cacheControl = properties.media().cacheControl();
        Duration ttl = Duration.ofSeconds(properties.media().presignTtlSeconds());
        List<VariantView> variantViews = variants.findByOrgIdAndMediaIdAndVersion(orgId, asset.getId(), asset.getCurrentVersion())
                .stream()
                .sorted(Comparator.comparing(MediaVariant::getFormat).thenComparingInt(MediaVariant::getWidth))
                .map(v -> new VariantView(v.getFormat(), v.getWidth(), v.getHeight(), v.getSizeBytes(), v.getObjectKey(),
                        storage.presignGet(v.getObjectKey(), ttl, cacheControl), v.isThumbnail()))
                .toList();
        return new MediaView(asset.getId(), asset.getKind(), asset.getTitle(), asset.getAltText(), asset.getFolder(),
                asset.getMimeType(), asset.getSizeBytes(), asset.getWidth(), asset.getHeight(), asset.getChecksum(),
                asset.getStatus(), asset.getCurrentVersion(), asset.getOwnerUserId(), asset.getCreatedAt(),
                asset.getUpdatedAt(), storage.url(asset.getId().toString()), variantViews);
    }

    private byte[] readAndValidate(MultipartFile file) {
        if (file == null || file.isEmpty()) throw ApiException.badRequest("empty_file", "Choose an image to upload");
        long max = properties.media().maxUploadBytes();
        if (file.getSize() > max) {
            throw ApiException.badRequest("file_too_large", "Images must be " + (max / (1024 * 1024)) + " MB or smaller");
        }
        try {
            byte[] bytes = file.getBytes();
            detectMime(bytes); // throws for anything that is not a supported image
            return bytes;
        } catch (IOException e) {
            throw ApiException.badRequest("read_failed", "The upload could not be read");
        }
    }

    /** Magic-byte detection: the declared content type is never trusted. */
    static String detectMime(byte[] b) {
        if (b.length < 12) throw ApiException.badRequest("unsupported_type", "That file is not a supported image");
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "image/jpeg";
        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "image/png";
        if (b[0] == 'G' && b[1] == 'I' && b[2] == 'F') return "image/gif";
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        if (b[4] == 'f' && b[5] == 't' && b[6] == 'y' && b[7] == 'p') {
            String brand = new String(b, 8, Math.min(4, b.length - 8));
            if (brand.startsWith("avif") || brand.startsWith("avis")) return "image/avif";
        }
        throw ApiException.badRequest("unsupported_type",
                "Only JPEG, PNG, WebP, AVIF and GIF images are accepted");
    }

    private static String extensionFor(String mime) {
        return switch (mime) {
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            case "image/avif" -> "avif";
            case "image/gif" -> "gif";
            default -> "jpg";
        };
    }

    private static String sha256(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private static String blankToDefault(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    /* ------------------------------------------------------------- redis cache */

    private String cacheKey(UUID mediaId) {
        return "media:asset:" + TenantContext.orNull() + ":" + mediaId;
    }

    private MediaView readCache(UUID mediaId) {
        StringRedisTemplate redis = redisProvider.getIfAvailable();
        if (redis == null) return null;
        try {
            String json = redis.opsForValue().get(cacheKey(mediaId));
            return json == null ? null : objectMapper.readValue(json, MediaView.class);
        } catch (Exception e) {
            // The cache is an optimisation: a Redis problem must never fail a media read.
            log.debug("Media cache read skipped: {}", e.getMessage());
            return null;
        }
    }

    private void writeCache(UUID mediaId, MediaView view) {
        StringRedisTemplate redis = redisProvider.getIfAvailable();
        if (redis == null) return;
        try {
            redis.opsForValue().set(cacheKey(mediaId), objectMapper.writeValueAsString(view), CACHE_TTL);
        } catch (Exception e) {
            log.debug("Media cache write skipped: {}", e.getMessage());
        }
    }

    private void evict(UUID mediaId) {
        StringRedisTemplate redis = redisProvider.getIfAvailable();
        if (redis == null) return;
        try {
            redis.delete(cacheKey(mediaId));
        } catch (Exception e) {
            log.debug("Media cache evict skipped: {}", e.getMessage());
        }
    }
}
