package com.ratvic.api.media;

import com.ratvic.api.config.RatvicProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.net.URI;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

/**
 * Cloudflare R2 adapter (S3-compatible API).
 *
 * <p>Credentials are read from the environment at startup and held only in this process —
 * they are never serialised into a response, a log line or a front-end bundle. R2 requires
 * path-style addressing against the account endpoint and the {@code auto} region.
 */
public class R2MediaStorage implements MediaStorage {
    private static final Logger log = LoggerFactory.getLogger(R2MediaStorage.class);

    private final S3Client client;
    private final S3Presigner presigner;
    private final String bucket;
    private final String publicBaseUrl;

    public R2MediaStorage(RatvicProperties.Media media) {
        // Name the missing variables explicitly: "one of five is blank" is the difference between
        // a one-minute fix and a deploy loop.
        List<String> missing = new ArrayList<>();
        if (isBlank(media.accountId())) missing.add("R2_ACCOUNT_ID");
        if (isBlank(media.accessKeyId())) missing.add("R2_ACCESS_KEY_ID");
        if (isBlank(media.secretAccessKey())) missing.add("R2_SECRET_ACCESS_KEY");
        if (isBlank(media.bucket())) missing.add("R2_BUCKET");
        if (!missing.isEmpty()) {
            throw new IllegalStateException(
                    "Media provider is 'r2' but these environment variables are empty: " + String.join(", ", missing)
                            + ". Either set them, or set RATVIC_MEDIA_PROVIDER=local to use the container filesystem. "
                            + "For a provider other than Cloudflare R2 (Neon Object Storage, Supabase, Backblaze B2) "
                            + "also set R2_ENDPOINT and R2_REGION.");
        }
        String endpoint = isBlank(media.endpoint())
                ? "https://" + media.accountId() + ".r2.cloudflarestorage.com"
                : media.endpoint();

        var credentials = StaticCredentialsProvider.create(
                AwsBasicCredentials.create(media.accessKeyId(), media.secretAccessKey()));
        var configuration = S3Configuration.builder().pathStyleAccessEnabled(true).build();

        // R2 wants `auto`; other S3-compatible providers want their own region name.
        Region region = Region.of(media.region() == null || media.region().isBlank() ? "auto" : media.region());
        this.client = S3Client.builder()
                .endpointOverride(URI.create(endpoint))
                .region(region)
                .credentialsProvider(credentials)
                .serviceConfiguration(configuration)
                .build();
        this.presigner = S3Presigner.builder()
                .endpointOverride(URI.create(endpoint))
                .region(region)
                .credentialsProvider(credentials)
                .serviceConfiguration(configuration)
                .build();
        this.bucket = media.bucket();
        this.publicBaseUrl = media.publicBaseUrl();
        log.info("Media storage: Cloudflare R2 (bucket={}, publicBaseUrl={})", bucket,
                isBlank(publicBaseUrl) ? "none (presigned URLs only)" : publicBaseUrl);
    }

    @Override
    public void put(String key, byte[] content, String contentType) {
        client.putObject(PutObjectRequest.builder()
                        .bucket(bucket)
                        .key(key)
                        .contentType(contentType)
                        .cacheControl("public, max-age=31536000, immutable")
                        .build(),
                RequestBody.fromBytes(content));
    }

    @Override
    public byte[] get(String key) {
        try {
            return client.getObjectAsBytes(GetObjectRequest.builder().bucket(bucket).key(key).build()).asByteArray();
        } catch (NoSuchKeyException e) {
            throw com.ratvic.api.common.ApiException.notFound("Media object");
        }
    }

    @Override
    public void delete(String key) {
        try {
            client.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(key).build());
        } catch (S3Exception e) {
            // Deleting a missing object is not an error for the caller; log and continue.
            log.warn("R2 delete failed for key {}: {}", key, e.getMessage());
        }
    }

    @Override
    public boolean exists(String key) {
        try {
            client.headObject(HeadObjectRequest.builder().bucket(bucket).key(key).build());
            return true;
        } catch (S3Exception e) {
            return false;
        }
    }

    @Override
    public String presignGet(String key, Duration ttl, String cacheControl) {
        if (!isBlank(publicBaseUrl)) {
            return url(key);
        }
        var request = GetObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .responseCacheControl(cacheControl)
                .build();
        var presigned = presigner.presignGetObject(GetObjectPresignRequest.builder()
                .signatureDuration(ttl)
                .getObjectRequest(request)
                .build());
        return presigned.url().toString();
    }

    @Override
    public String url(String key) {
        return isBlank(publicBaseUrl) ? key : publicBaseUrl.replaceAll("/+$", "") + "/" + key;
    }

    @Override
    public String providerName() { return "r2"; }

    private static boolean isBlank(String value) { return value == null || value.isBlank(); }
}
