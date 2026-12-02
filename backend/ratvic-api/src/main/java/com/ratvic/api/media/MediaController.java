package com.ratvic.api.media;

import com.ratvic.api.common.PageResponse;
import com.ratvic.api.media.MediaDtos.*;
import com.ratvic.api.security.AppUserPrincipal;
import com.ratvic.api.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Media library API. Reads are open to any authenticated member of the organisation; every
 * write requires the ANALYST role or above, and deletion requires ADMIN — the same rules as the
 * rest of the platform, enforced here and in the service.
 */
@RestController
@RequestMapping("/api/v1/media")
public class MediaController {
    private final MediaService service;

    public MediaController(MediaService service) { this.service = service; }

    @GetMapping("/capabilities")
    public MediaCapabilities capabilities() {
        CurrentUser.require();
        return service.capabilities();
    }

    @GetMapping
    public PageResponse<MediaView> list(@RequestParam(defaultValue = "0") int page,
                                        @RequestParam(defaultValue = "24") int size,
                                        @RequestParam(required = false) MediaKind kind,
                                        @RequestParam(required = false) String q) {
        CurrentUser.require();
        return service.list(page, size, kind, q);
    }

    @GetMapping("/{id}")
    public MediaView get(@PathVariable UUID id) {
        CurrentUser.require();
        return service.get(id);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MediaView> upload(@RequestPart("file") MultipartFile file,
                                            @RequestParam(defaultValue = "GENERIC") MediaKind kind,
                                            @RequestParam(required = false) String title,
                                            @RequestParam(required = false) String altText,
                                            @RequestParam(required = false) String folder,
                                            @RequestParam(required = false) Integer cropX,
                                            @RequestParam(required = false) Integer cropY,
                                            @RequestParam(required = false) Integer cropWidth,
                                            @RequestParam(required = false) Integer cropHeight) {
        AppUserPrincipal principal = CurrentUser.require();
        requireWrite(principal);
        CropRect crop = cropWidth == null || cropHeight == null
                ? null
                : new CropRect(cropX == null ? 0 : cropX, cropY == null ? 0 : cropY, cropWidth, cropHeight);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.upload(file, kind, title, altText, folder, crop, principal));
    }

    @PutMapping(value = "/{id}/content", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public MediaView replace(@PathVariable UUID id,
                             @RequestPart("file") MultipartFile file,
                             @RequestParam(required = false) Integer cropX,
                             @RequestParam(required = false) Integer cropY,
                             @RequestParam(required = false) Integer cropWidth,
                             @RequestParam(required = false) Integer cropHeight) {
        AppUserPrincipal principal = CurrentUser.require();
        requireWrite(principal);
        CropRect crop = cropWidth == null || cropHeight == null
                ? null
                : new CropRect(cropX == null ? 0 : cropX, cropY == null ? 0 : cropY, cropWidth, cropHeight);
        return service.replace(id, file, crop, principal);
    }

    @PatchMapping("/{id}")
    public MediaView update(@PathVariable UUID id, @Valid @RequestBody UpdateMediaRequest request) {
        AppUserPrincipal principal = CurrentUser.require();
        requireWrite(principal);
        return service.updateMetadata(id, request, principal);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        AppUserPrincipal principal = CurrentUser.require();
        if (!principal.isAdmin()) {
            throw com.ratvic.api.common.ApiException.forbidden("Deleting media requires the ADMIN role");
        }
        service.delete(id, principal);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/presign")
    public PresignResponse presign(@PathVariable UUID id, @RequestBody(required = false) PresignRequest request) {
        CurrentUser.require();
        return service.presign(id, request == null ? null : request.format(), request == null ? null : request.width());
    }

    /**
     * Authenticated blob endpoint, used only when the local storage provider is active. With R2
     * the browser fetches the object straight from Cloudflare using a presigned or public URL.
     */
    @GetMapping("/blob/{*key}")
    public ResponseEntity<byte[]> blob(@PathVariable String key) {
        CurrentUser.require();
        String objectKey = key.startsWith("/") ? key.substring(1) : key;
        byte[] bytes = service.readObject(objectKey);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePrivate())
                .body(bytes);
    }

    private static void requireWrite(AppUserPrincipal principal) {
        if (!principal.canWrite()) {
            throw com.ratvic.api.common.ApiException.forbidden("Analyst role or above is required to manage media");
        }
    }
}
