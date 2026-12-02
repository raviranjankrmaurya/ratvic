package com.ratvic.api.media;

import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class MediaDtos {
    private MediaDtos() {}

    public record CropRect(
            @NotNull @Min(0) Integer x,
            @NotNull @Min(0) Integer y,
            @NotNull @Min(16) Integer width,
            @NotNull @Min(16) Integer height) {}

    public record VariantView(MediaVariantFormat format, int width, int height, long sizeBytes,
                              String objectKey, String url, boolean thumbnail) {}

    public record MediaView(UUID id, MediaKind kind, String title, String altText, String folder,
                            String mimeType, long sizeBytes, int width, int height, String checksum,
                            MediaStatus status, int version, UUID ownerUserId,
                            Instant createdAt, Instant updatedAt,
                            String publicUrl, List<VariantView> variants) {}

    public record UpdateMediaRequest(
            @Size(max = 200) String title,
            @Size(max = 300) String altText,
            @Size(max = 120) String folder) {}

    public record PresignRequest(@Size(max = 20) String format, @Positive Integer width) {}

    public record PresignResponse(String url, Instant expiresAt, String cacheControl) {}

    public record MediaCapabilities(List<String> readableFormats, List<String> writableFormats,
                                    long maxUploadBytes, List<Integer> widths, String storageProvider) {}
}
