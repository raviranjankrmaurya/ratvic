package com.ratvic.api.documents;

import com.ratvic.api.audit.AuditService;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.PageResponse;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.security.AppUserPrincipal;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class DocumentService {
    private static final List<String> ALLOWED = List.of("application/pdf", "image/png", "image/jpeg", "image/webp");
    private static final long MAX_BYTES = 20L * 1024 * 1024;

    private final DocumentRepository repository;
    private final DocumentStorage storage;
    private final AuditService audit;

    public DocumentService(DocumentRepository repository, DocumentStorage storage, AuditService audit) {
        this.repository = repository;
        this.storage = storage;
        this.audit = audit;
    }

    public record DocumentView(UUID id, String fileName, String contentType, long sizeBytes, DocumentKind kind,
                               Instant uploadedAt, String downloadPath) {}

    @Transactional
    public DocumentView upload(MultipartFile file, DocumentKind kind, AppUserPrincipal principal) {
        UUID orgId = TenantContext.require();
        if (file.isEmpty()) throw ApiException.badRequest("empty_file", "The file is empty");
        if (file.getSize() > MAX_BYTES) throw ApiException.badRequest("file_too_large", "Documents must be 20 MB or smaller");
        String contentType = file.getContentType() == null ? "application/octet-stream" : file.getContentType();
        if (!ALLOWED.contains(contentType)) {
            throw ApiException.badRequest("unsupported_type", "Only PDF, PNG, JPEG and WebP are accepted");
        }

        String key = orgId + "/" + UUID.randomUUID() + "-" + sanitise(file.getOriginalFilename());
        try (InputStream in = file.getInputStream()) {
            storage.put(key, in, file.getSize(), contentType);
        } catch (IOException e) {
            throw ApiException.badRequest("read_failed", "The upload could not be read");
        }

        DocumentRecord record = new DocumentRecord();
        record.setOrgId(orgId);
        record.setFileName(sanitise(file.getOriginalFilename()));
        record.setContentType(contentType);
        record.setSizeBytes(file.getSize());
        record.setStorageKey(key);
        record.setKind(kind == null ? DocumentKind.OTHER : kind);
        record.setUploadedBy(principal.userId());
        record.setSha256(sha256Of(key, storage));
        DocumentRecord saved = repository.save(record);
        audit.recordCurrent("document.uploaded", "document", saved.getId(), saved.getFileName());
        return toView(saved);
    }

    public PageResponse<DocumentView> list(int page, int size) {
        UUID orgId = TenantContext.require();
        return PageResponse.of(repository.findByOrgIdAndArchivedFalseOrderByCreatedAtDesc(orgId,
                PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)))), this::toView);
    }

    /** Download is always tenant-checked; the storage key is never exposed to the client. */
    public InputStream open(UUID id, AppUserPrincipal principal) {
        UUID orgId = TenantContext.require();
        DocumentRecord record = repository.findByIdAndOrgId(id, orgId)
                .orElseThrow(() -> ApiException.notFound("Document"));
        audit.recordCurrent("document.downloaded", "document", id, record.getFileName());
        return storage.get(record.getStorageKey());
    }

    public DocumentRecord requireRecord(UUID id) {
        return repository.findByIdAndOrgId(id, TenantContext.require()).orElseThrow(() -> ApiException.notFound("Document"));
    }

    private DocumentView toView(DocumentRecord r) {
        return new DocumentView(r.getId(), r.getFileName(), r.getContentType(), r.getSizeBytes(), r.getKind(),
                r.getCreatedAt(), "/api/v1/documents/" + r.getId() + "/content");
    }

    private static String sanitise(String name) {
        String base = name == null ? "document" : name.replaceAll("[^A-Za-z0-9._-]", "_");
        return base.length() > 120 ? base.substring(base.length() - 120) : base;
    }

    private static String sha256Of(String key, DocumentStorage storage) {
        try (InputStream in = storage.get(key)) {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(in.readAllBytes()));
        } catch (Exception e) {
            return "unavailable";
        }
    }
}
