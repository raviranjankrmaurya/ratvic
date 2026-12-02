package com.ratvic.api.security;

import com.ratvic.api.common.TenantContext;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Sets the PostgreSQL session variable used by the row-level-security policies for the
 * duration of the surrounding transaction (is_local = true), so the database enforces
 * tenant isolation independently of the query the repository wrote.
 */
@Aspect
@Component
@Order(Ordered.LOWEST_PRECEDENCE - 10)
public class TenantRlsAspect {
    private final JdbcTemplate jdbc;

    public TenantRlsAspect(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Around("@annotation(org.springframework.transaction.annotation.Transactional)")
    public Object bindTenant(ProceedingJoinPoint joinPoint) throws Throwable {
        UUID orgId = TenantContext.orNull();
        if (orgId != null) {
            jdbc.queryForObject("select set_config('ratvic.org_id', ?, true)", String.class, orgId.toString());
        }
        return joinPoint.proceed();
    }
}
