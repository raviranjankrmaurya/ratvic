package com.ratvic.api.cms;

import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.PageResponse;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.security.CurrentUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/cms")
public class CmsController {
    private final CmsRepository repository;

    public CmsController(CmsRepository repository) { this.repository = repository; }

    @GetMapping("/articles")
    public PageResponse<CmsArticle> list(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size,
                                         @RequestParam(defaultValue = "false") boolean includeDrafts) {
        UUID orgId = TenantContext.require();
        var pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        if (includeDrafts) {
            CurrentUser.requireAdmin();
            return PageResponse.of(repository.findByOrgIdOrderByCreatedAtDesc(orgId, pageable), a -> a);
        }
        return PageResponse.of(repository.findByOrgIdAndPublishedTrueOrderByPublishedAtDesc(orgId, pageable), a -> a);
    }

    @PostMapping("/articles")
    public CmsArticle create(@RequestBody Map<String, Object> body) {
        CurrentUser.requireAdmin();
        CmsArticle article = new CmsArticle();
        article.setOrgId(TenantContext.require());
        article.setSlug(String.valueOf(body.getOrDefault("slug", "article-" + UUID.randomUUID())));
        article.setTitle(String.valueOf(body.get("title")));
        article.setCategory(String.valueOf(body.getOrDefault("category", "General")));
        article.setExcerpt(String.valueOf(body.getOrDefault("excerpt", "")));
        article.setBody(String.valueOf(body.getOrDefault("body", "")));
        return repository.save(article);
    }

    @PostMapping("/articles/{id}/publish")
    public CmsArticle publish(@PathVariable UUID id) {
        CurrentUser.requireAdmin();
        CmsArticle article = repository.findById(id)
                .filter(a -> a.getOrgId().equals(TenantContext.require()))
                .orElseThrow(() -> ApiException.notFound("Article"));
        article.setPublished(true);
        article.setPublishedAt(Instant.now());
        return article;
    }
}
