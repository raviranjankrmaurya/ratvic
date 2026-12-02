package com.ratvic.api.media;

import com.ratvic.api.common.ApiException;
import com.ratvic.api.media.MediaDtos.CropRect;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Deterministic image processing: decode, optional crop, resize to the configured widths and
 * encode the configured formats.
 *
 * <p>WEBP and JPEG are written by ImageIO with an explicit quality setting. AVIF depends on a
 * writer being registered on the JVM; when none is present the format is skipped and reported
 * through {@link #writableFormats()} rather than silently producing nothing. Every variant is
 * generated from the original bytes, never from another variant, so quality does not degrade.
 */
public class ImagePipeline {
    private static final Logger log = LoggerFactory.getLogger(ImagePipeline.class);

    public record Generated(MediaVariantFormat format, int width, int height, boolean thumbnail, byte[] bytes) {}

    private final List<Integer> widths;
    private final List<MediaVariantFormat> formats;
    private final float quality;
    private final int thumbnailWidth;
    private final int maxDimension;

    public ImagePipeline(List<Integer> widths, List<MediaVariantFormat> formats, float quality,
                         int thumbnailWidth, int maxDimension) {
        ImageIO.setUseCache(false);
        this.widths = widths.stream().filter(w -> w > 0).distinct().sorted().toList();
        this.formats = formats;
        this.quality = Math.min(1.0f, Math.max(0.1f, quality));
        this.thumbnailWidth = thumbnailWidth;
        this.maxDimension = maxDimension;
    }

    /** Formats this JVM can actually write. AVIF is usually absent without a plugin. */
    public List<String> writableFormats() {
        return formats.stream().filter(this::supports).map(MediaVariantFormat::name).toList();
    }

    public List<String> readableFormats() {
        Set<String> names = new LinkedHashSet<>();
        for (String name : ImageIO.getReaderFormatNames()) names.add(name.toLowerCase());
        return List.copyOf(names);
    }

    public boolean supports(MediaVariantFormat format) {
        return ImageIO.getImageWritersByFormatName(format.writerFormat()).hasNext();
    }

    public BufferedImage decode(byte[] bytes) {
        try {
            BufferedImage image = ImageIO.read(new ByteArrayInputStream(bytes));
            if (image == null) {
                throw ApiException.badRequest("unreadable_image", "The file is not an image this server can decode");
            }
            if (image.getWidth() > maxDimension || image.getHeight() > maxDimension) {
                throw ApiException.badRequest("image_too_large",
                        "Images must be at most " + maxDimension + " px on either side");
            }
            return image;
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw ApiException.badRequest("unreadable_image", "The image could not be decoded");
        }
    }

    public BufferedImage applyCrop(BufferedImage source, CropRect crop) {
        if (crop == null) return source;
        int x = Math.min(crop.x(), Math.max(0, source.getWidth() - 16));
        int y = Math.min(crop.y(), Math.max(0, source.getHeight() - 16));
        int width = Math.min(crop.width(), source.getWidth() - x);
        int height = Math.min(crop.height(), source.getHeight() - y);
        if (width < 16 || height < 16) {
            throw ApiException.badRequest("invalid_crop", "The crop area must be at least 16×16 px inside the image");
        }
        return source.getSubimage(x, y, width, height);
    }

    public BufferedImage resize(BufferedImage source, int targetWidth) {
        int width = Math.min(targetWidth, source.getWidth());
        if (width == source.getWidth()) return source;
        int height = Math.max(1, Math.round(source.getHeight() * (width / (float) source.getWidth())));
        BufferedImage target = new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = target.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.drawImage(source, 0, 0, width, height, null);
        } finally {
            g.dispose();
        }
        return target;
    }

    /** Generates every supported width plus a thumbnail, per writable format. */
    public List<Generated> generate(BufferedImage source, CropRect crop) {
        BufferedImage base = applyCrop(source, crop);
        List<Generated> out = new ArrayList<>();
        for (MediaVariantFormat format : formats) {
            if (!supports(format)) {
                log.debug("Skipping {} variants: no ImageIO writer on this JVM", format);
                continue;
            }
            for (int width : widths) {
                BufferedImage resized = resize(base, width);
                out.add(new Generated(format, resized.getWidth(), resized.getHeight(), false, encode(resized, format)));
            }
            if (thumbnailWidth > 0) {
                BufferedImage thumb = resize(base, thumbnailWidth);
                out.add(new Generated(format, thumb.getWidth(), thumb.getHeight(), true, encode(thumb, format)));
            }
        }
        if (out.isEmpty()) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "no_image_encoder",
                    "No image encoder is available on the server for the configured formats");
        }
        return out;
    }

    /**
     * Encodes with an explicit quality, degrading gracefully: some ImageIO plugins (the WebP
     * plugin among them) reject a compression param, or refuse the source colour model. Each
     * fallback is still a real encode of the original pixels — never a re-encode of a derivative.
     */
    public byte[] encode(BufferedImage image, MediaVariantFormat format) {
        List<Throwable> failures = new ArrayList<>();
        BufferedImage prepared = format == MediaVariantFormat.JPEG ? flatten(image) : image;

        try {
            return write(prepared, format, true);
        } catch (Exception e) {
            failures.add(e);
        }
        try {
            return write(prepared, format, false);
        } catch (Exception e) {
            failures.add(e);
        }
        try {
            return write(flatten(prepared), format, false);
        } catch (Exception e) {
            failures.add(e);
        }

        Throwable last = failures.get(failures.size() - 1);
        log.error("Encoding to {} failed after {} attempts: {}", format, failures.size(), last.toString());
        throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "encode_failed",
                "The image could not be encoded as " + format + ": " + last.getMessage());
    }

    private byte[] write(BufferedImage image, MediaVariantFormat format, boolean withQuality) throws Exception {
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName(format.writerFormat());
        if (!writers.hasNext()) {
            throw new IllegalStateException("No ImageIO writer registered for " + format.writerFormat());
        }
        ImageWriter writer = writers.next();
        try (ByteArrayOutputStream buffer = new ByteArrayOutputStream();
             ImageOutputStream stream = ImageIO.createImageOutputStream(buffer)) {
            writer.setOutput(stream);
            ImageWriteParam params = writer.getDefaultWriteParam();
            if (withQuality && params.canWriteCompressed()) {
                params.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                params.setCompressionQuality(quality);
            }
            writer.write(null, new IIOImage(image, null, null), params);
            stream.flush();
            return buffer.toByteArray();
        } finally {
            writer.dispose();
        }
    }

    /** JPEG has no alpha channel: composite onto white so transparency does not turn black. */
    private static BufferedImage flatten(BufferedImage source) {
        if (source.getType() == BufferedImage.TYPE_INT_RGB) return source;
        BufferedImage rgb = new BufferedImage(source.getWidth(), source.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = rgb.createGraphics();
        try {
            g.setColor(java.awt.Color.WHITE);
            g.fillRect(0, 0, source.getWidth(), source.getHeight());
            g.drawImage(source, 0, 0, null);
        } finally {
            g.dispose();
        }
        return rgb;
    }
}
