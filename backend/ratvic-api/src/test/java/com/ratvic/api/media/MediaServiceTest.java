package com.ratvic.api.media;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ratvic.api.audit.AuditService;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.config.RatvicProperties;
import com.ratvic.api.media.MediaRepositories.AssetRepository;
import com.ratvic.api.media.MediaRepositories.VariantRepository;
import com.ratvic.api.security.AppUserPrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mockito;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * End-to-end exercise of the media pipeline against a real filesystem store and real image
 * codecs: upload generates variants, replacement keeps the media id while moving the version,
 * deletion removes the objects, and a non-image is refused before anything is stored.
 *
 * <p>Cloudflare R2 is not contacted here — there are no credentials in this environment. The
 * R2 adapter is covered separately by {@link R2PresignTest} (presigning is computed locally).
 */
class MediaServiceTest {

    @TempDir Path storageRoot;

    private final UUID orgId = UUID.randomUUID();
    private AssetRepository assets;
    private VariantRepository variants;
    private MediaService service;
    private MediaAsset stored;
    private final List<MediaVariant> variantRows = new ArrayList<>();

    @BeforeEach
    void setUp() {
        assets = Mockito.mock(AssetRepository.class);
        variants = Mockito.mock(VariantRepository.class);
        TenantContext.set(orgId);

        when(assets.save(any(MediaAsset.class))).thenAnswer(invocation -> {
            MediaAsset asset = invocation.getArgument(0);
            stored = asset;
            return asset;
        });
        when(assets.findByIdAndOrgId(any(), any())).thenAnswer(invocation -> Optional.ofNullable(stored));
        when(variants.save(any(MediaVariant.class))).thenAnswer(invocation -> {
            MediaVariant variant = invocation.getArgument(0);
            variantRows.add(variant);
            return variant;
        });
        when(variants.findByOrgIdAndMediaIdOrderByWidthAsc(any(), any())).thenAnswer(invocation -> List.copyOf(variantRows));
        when(variants.findByOrgIdAndMediaIdAndVersion(any(), any(), any(Integer.class))).thenAnswer(invocation -> {
            int version = invocation.getArgument(2);
            return variantRows.stream().filter(v -> v.getVersion() == version).toList();
        });
        Mockito.doAnswer(invocation -> {
            variantRows.remove(invocation.getArgument(0));
            return null;
        }).when(variants).delete(any(MediaVariant.class));

        RatvicProperties.Media media = new RatvicProperties.Media("local", "", "", "", "", "", "", "auto", true,
                20L * 1024 * 1024, 900, List.of(320, 640, 1280), List.of("WEBP"), 0.82f, 160, 8000,
                "public, max-age=31536000, immutable", storageRoot.toString());
        RatvicProperties properties = new RatvicProperties(
                new RatvicProperties.Security("test-secret-that-is-long-enough-for-hmac", 30, 14, List.of(), 120),
                new RatvicProperties.Storage("local", storageRoot.toString()),
                new RatvicProperties.Email("resend", "", "RATVIC <hello@ratvic.in>", "hello@ratvic.in"),
                new RatvicProperties.Ai(false, 4000), media);

        ImagePipeline pipeline = new ImagePipeline(media.widths(), List.of(MediaVariantFormat.WEBP),
                media.quality(), media.thumbnailWidth(), media.maxDimension());
        // No Redis in this test: the service must work without a cache.
        service = new MediaService(assets, variants, new LocalMediaStorage(media), pipeline,
                Mockito.mock(AuditService.class), properties,
                new StaticListableBeanFactory().getBeanProvider(org.springframework.data.redis.core.StringRedisTemplate.class),
                new ObjectMapper());
    }

    @AfterEach
    void tearDown() { TenantContext.clear(); }

    private AppUserPrincipal principal() {
        return new AppUserPrincipal(UUID.randomUUID(), orgId, "admin@example.com", "ADMIN");
    }

    private byte[] png(int width, int height) throws Exception {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setColor(new Color(0x0B, 0x0F, 0x14));
        g.fillRect(0, 0, width, height);
        g.setColor(new Color(0x3D, 0xDC, 0x97));
        g.fillOval(20, 20, width / 2, height / 2);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }

    private MockMultipartFile upload(byte[] bytes, String name) {
        return new MockMultipartFile("file", name, "image/png", bytes);
    }

    @Test
    @DisplayName("upload stores the original plus one variant per width and a thumbnail")
    void uploadGeneratesVariants() throws Exception {
        var view = service.upload(upload(png(1600, 1000), "hero.png"), MediaKind.BANNER, "Hero", "Homepage hero",
                "website", null, principal());

        assertThat(view.id()).isNotNull();
        assertThat(view.version()).isEqualTo(1);
        assertThat(view.mimeType()).isEqualTo("image/png");
        assertThat(view.width()).isEqualTo(1600);
        assertThat(view.altText()).isEqualTo("Homepage hero");

        // 3 widths + 1 thumbnail, all WebP.
        assertThat(view.variants()).hasSize(4);
        assertThat(view.variants()).allMatch(v -> v.format() == MediaVariantFormat.WEBP);
        assertThat(view.variants()).anyMatch(v -> v.thumbnail() && v.width() <= 160);

        for (var variant : view.variants()) {
            assertThat(variant.objectKey()).contains("/v1/");
            assertThat(Files.exists(storageRoot.resolve(variant.objectKey()))).isTrue();
            assertThat(variant.sizeBytes()).isGreaterThan(0);
        }
        assertThat(Files.exists(storageRoot.resolve("media/" + orgId + "/" + view.id() + "/v1/original.png"))).isTrue();
    }

    @Test
    @DisplayName("replacement keeps the media id and moves the version")
    void replaceKeepsStableId() throws Exception {
        var first = service.upload(upload(png(800, 600), "a.png"), MediaKind.PRODUCT, "Product", "alt", "shop",
                null, principal());
        List<String> oldKeys = first.variants().stream().map(v -> v.objectKey()).toList();

        var replaced = service.replace(first.id(), upload(png(1200, 900), "b.png"), null, principal());

        assertThat(replaced.id()).isEqualTo(first.id());
        assertThat(replaced.version()).isEqualTo(2);
        assertThat(replaced.width()).isEqualTo(1200);
        assertThat(replaced.variants()).allMatch(v -> v.objectKey().contains("/v2/"));
        // Old objects are gone; the old URLs 404 rather than serving stale bytes.
        assertThat(oldKeys).allMatch(key -> !Files.exists(storageRoot.resolve(key)));
    }

    @Test
    @DisplayName("deletion soft-deletes the row and removes every object")
    void deleteRemovesObjects() throws Exception {
        var view = service.upload(upload(png(640, 480), "c.png"), MediaKind.THUMBNAIL, "Thumb", "alt", "misc",
                null, principal());
        List<String> keys = view.variants().stream().map(v -> v.objectKey()).toList();

        service.delete(view.id(), principal());

        assertThat(stored.getStatus()).isEqualTo(MediaStatus.DELETED);
        assertThat(keys).allMatch(key -> !Files.exists(storageRoot.resolve(key)));
        assertThatThrownBy(() -> service.get(view.id())).isInstanceOf(ApiException.class);
    }

    @Test
    @DisplayName("a non-image upload is refused before anything is stored")
    void rejectsNonImage() {
        MockMultipartFile text = new MockMultipartFile("file", "notes.txt", "image/png", "hello world, not an image".getBytes());
        assertThatThrownBy(() -> service.upload(text, MediaKind.GENERIC, null, null, null, null, principal()))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Only JPEG, PNG, WebP, AVIF and GIF");
        assertThat(variantRows).isEmpty();
    }

    @Test
    @DisplayName("magic bytes decide the type, not the declared content type")
    void sniffsMagicBytes() throws Exception {
        byte[] jpeg = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0, 0, 0, 0, 0, 0, 0};
        byte[] webp = new byte[]{'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'};
        assertThat(MediaService.detectMime(jpeg)).isEqualTo("image/jpeg");
        assertThat(MediaService.detectMime(webp)).isEqualTo("image/webp");
    }

    @Test
    @DisplayName("an oversized upload is refused by size before decoding")
    void rejectsOversized() {
        MockMultipartFile huge = Mockito.mock(MockMultipartFile.class);
        when(huge.isEmpty()).thenReturn(false);
        when(huge.getSize()).thenReturn(21L * 1024 * 1024);
        assertThatThrownBy(() -> service.upload(huge, MediaKind.GENERIC, null, null, null, null, principal()))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("20 MB or smaller");
    }

    @Test
    @DisplayName("presign returns the URL of the requested variant")
    void presignReturnsVariantUrl() throws Exception {
        var view = service.upload(upload(png(800, 600), "d.png"), MediaKind.GENERIC, "D", "alt", "misc", null, principal());

        var presigned = service.presign(view.id(), "WEBP", 320);

        assertThat(presigned.url()).contains("/v1/");
        assertThat(presigned.cacheControl()).contains("immutable");
        assertThat(presigned.expiresAt()).isAfter(java.time.Instant.now());
    }

    @Test
    @DisplayName("capabilities report which formats this JVM can actually write")
    void capabilitiesReportWritableFormats() {
        var capabilities = service.capabilities();
        assertThat(capabilities.maxUploadBytes()).isEqualTo(20L * 1024 * 1024);
        assertThat(capabilities.widths()).containsExactly(320, 640, 1280);
        assertThat(capabilities.storageProvider()).isEqualTo("local");
        assertThat(capabilities.writableFormats()).isNotEmpty();
    }
}
