package com.ratvic.api.documents;

import com.ratvic.api.common.PageResponse;
import com.ratvic.api.security.CurrentUser;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/documents")
public class DocumentController {
    private final DocumentService service;

    public DocumentController(DocumentService service) { this.service = service; }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DocumentService.DocumentView> upload(@RequestPart("file") MultipartFile file,
                                                              @RequestParam(defaultValue = "OTHER") DocumentKind kind) {
        var principal = CurrentUser.require();
        if (!principal.canWrite()) throw com.ratvic.api.common.ApiException.forbidden("Analyst role or above required");
        return ResponseEntity.status(HttpStatus.CREATED).body(service.upload(file, kind, principal));
    }

    @GetMapping
    public PageResponse<DocumentService.DocumentView> list(@RequestParam(defaultValue = "0") int page,
                                                           @RequestParam(defaultValue = "20") int size) {
        return service.list(page, size);
    }

    @GetMapping("/{id}/content")
    public ResponseEntity<InputStreamResource> content(@PathVariable UUID id) {
        var principal = CurrentUser.require();
        var stream = service.open(id, principal);
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "private, max-age=60")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(new InputStreamResource(stream));
    }
}
