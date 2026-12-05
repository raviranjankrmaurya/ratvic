package com.ratvic.api.security;

import com.ratvic.api.auth.ClerkUserResolver;
import com.ratvic.api.common.TenantContext;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final ClerkTokenVerifier clerkVerifier;
    private final ClerkUserResolver clerkUserResolver;

    public JwtAuthenticationFilter(JwtService jwtService, ClerkTokenVerifier clerkVerifier,
                                   ClerkUserResolver clerkUserResolver) {
        this.jwtService = jwtService;
        this.clerkVerifier = clerkVerifier;
        this.clerkUserResolver = clerkUserResolver;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                    @NonNull FilterChain chain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);
            // Our own HS256 token first; a Clerk session token is the fallback so both sign-in
            // paths coexist during and after the migration.
            AppUserPrincipal principal = jwtService.parse(token);
            if (principal == null) {
                Optional<ClerkIdentity> identity = clerkVerifier.verify(token);
                if (identity.isPresent()) principal = clerkUserResolver.resolve(identity.get());
            }
            if (principal != null) {
                var auth = new UsernamePasswordAuthenticationToken(
                        principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + principal.role())));
                SecurityContextHolder.getContext().setAuthentication(auth);
                TenantContext.set(principal.organisationId());
            }
        }
        try {
            chain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }
}
