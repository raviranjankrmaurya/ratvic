package com.ratvic.api.auth;

import com.ratvic.api.organisation.MembershipRepository;
import com.ratvic.api.organisation.OrganisationRepository;
import com.ratvic.api.security.AppUserPrincipal;
import com.ratvic.api.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService authService;
    private final MembershipRepository memberships;
    private final OrganisationRepository organisations;

    public AuthController(AuthService authService, MembershipRepository memberships, OrganisationRepository organisations) {
        this.authService = authService;
        this.memberships = memberships;
        this.organisations = organisations;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthDtos.AuthResponse> register(@Valid @RequestBody AuthDtos.RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public AuthDtos.AuthResponse login(@Valid @RequestBody AuthDtos.LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/forgot-password")
    public AuthDtos.MessageResponse forgot(@Valid @RequestBody AuthDtos.ForgotPasswordRequest request) {
        authService.requestPasswordReset(request);
        return new AuthDtos.MessageResponse("If that email exists, a reset link is on its way.");
    }

    @PostMapping("/reset-password")
    public AuthDtos.MessageResponse reset(@Valid @RequestBody AuthDtos.ResetPasswordRequest request) {
        authService.resetPassword(request);
        return new AuthDtos.MessageResponse("Password updated. You can sign in now.");
    }

    @GetMapping("/me")
    public AuthDtos.SessionUser me() {
        AppUserPrincipal principal = CurrentUser.require();
        var membership = memberships.findByOrgIdAndUserId(principal.organisationId(), principal.userId())
                .orElseThrow(() -> com.ratvic.api.common.ApiException.notFound("Membership"));
        String orgName = organisations.findById(principal.organisationId()).map(o -> o.getName()).orElse("Organisation");
        return new AuthDtos.SessionUser(principal.userId(), principal.email(), membership.getFullName(),
                principal.role(), principal.organisationId(), orgName);
    }
}
