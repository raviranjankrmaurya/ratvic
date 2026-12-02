package com.ratvic.api.media;

import com.ratvic.api.common.ApiException;
import com.ratvic.api.config.RatvicProperties;
import org.springframework.http.HttpStatus;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Duration;

/**
 * Filesystem adapter for local development and single-node deployments. Serves through the
 * API's authenticated blob endpoint instead of a public URL, so no bucket is needed to work
 * on the media library.
 */
public class LocalMediaStorage implements MediaStorage {
    private final Path root;
    private final String publicBaseUrl;

    public LocalMediaStorage(RatvicProperties.Media media) {
        this.root = Paths.get(media.localRoot()).toAbsolutePath().normalize();
        this.publicBaseUrl = media.publicBaseUrl();
    }

    @Override
    public void put(String key, byte[] content, String contentType) {
        Path target = resolve(key);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, content);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "storage_failed", "The media file could not be stored");
        }
    }

    @Override
    public byte[] get(String key) {
        try {
            return Files.readAllBytes(resolve(key));
        } catch (IOException e) {
            throw ApiException.notFound("Media object");
        }
    }

    @Override
    public void delete(String key) {
        try {
            Files.deleteIfExists(resolve(key));
        } catch (IOException ignored) {
            // Best effort: an orphaned dev file is not worth failing a delete over.
        }
    }

    @Override
    public boolean exists(String key) { return Files.exists(resolve(key)); }

    @Override
    public String presignGet(String key, Duration ttl, String cacheControl) { return url(key); }

    @Override
    public String url(String key) {
        if (publicBaseUrl != null && !publicBaseUrl.isBlank()) {
            return publicBaseUrl.replaceAll("/+$", "") + "/" + key;
        }
        // Served by MediaController#blob for the local provider.
        return "/api/v1/media/blob/" + key;
    }

    @Override
    public String providerName() { return "local"; }

    private Path resolve(String key) {
        Path candidate = root.resolve(key).normalize();
        if (!candidate.startsWith(root)) {
            throw ApiException.forbidden("Invalid storage key");
        }
        return candidate;
    }

    static void copy(Path from, Path to) throws IOException {
        Files.createDirectories(to.getParent());
        Files.copy(from, to, StandardCopyOption.REPLACE_EXISTING);
    }
}
