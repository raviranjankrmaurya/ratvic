package com.ratvic.api.media;

/**
 * Output formats. WEBP is always attempted; AVIF is attempted and skipped when no ImageIO
 * writer is installed on the JVM (see ImagePipeline#supports).
 */
public enum MediaVariantFormat {
    WEBP("webp", "image/webp"),
    AVIF("avif", "image/avif"),
    JPEG("jpeg", "image/jpeg"),
    PNG("png", "image/png");

    private final String writerFormat;
    private final String contentType;

    MediaVariantFormat(String writerFormat, String contentType) {
        this.writerFormat = writerFormat;
        this.contentType = contentType;
    }

    public String writerFormat() { return writerFormat; }
    public String contentType() { return contentType; }
}
