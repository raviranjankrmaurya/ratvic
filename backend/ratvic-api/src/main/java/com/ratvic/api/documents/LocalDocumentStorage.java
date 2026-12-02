package com.ratvic.api.documents;

import com.ratvic.api.common.ApiException;
import com.ratvic.api.config.RatvicProperties;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;

/**
 * Filesystem storage for local development and single-node deployments. Keys are
 * validated against traversal before any path is resolved.
 */
@Component
public class LocalDocumentStorage implements DocumentStorage {
    private final Path root;

    public LocalDocumentStorage(RatvicProperties properties) {
        this.root = Paths.get(properties.storage().localRoot()).toAbsolutePath().normalize();
    }

    @Override
    public String put(String key, InputStream content, long length, String contentType) {
        Path target = resolve(key);
        try {
            Files.createDirectories(target.getParent());
            Files.copy(content, target, StandardCopyOption.REPLACE_EXISTING);
            return key;
        } catch (IOException e) {
            throw new ApiException(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR, "storage_failed",
                    "The document could not be stored");
        }
    }

    @Override
    public InputStream get(String key) {
        try {
            return Files.newInputStream(resolve(key));
        } catch (IOException e) {
            throw ApiException.notFound("Document");
        }
    }

    @Override
    public void delete(String key) {
        try {
            Files.deleteIfExists(resolve(key));
        } catch (IOException ignored) {
            // Deleting an already-absent object is not an error.
        }
    }

    @Override
    public boolean exists(String key) {
        return Files.exists(resolve(key));
    }

    private Path resolve(String key) {
        Path candidate = root.resolve(key).normalize();
        if (!candidate.startsWith(root)) {
            throw ApiException.forbidden("Invalid storage key");
        }
        return candidate;
    }
}
