package com.ratvic.api.security;

import com.ratvic.api.common.ApiException;
import com.ratvic.api.organisation.Role;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RbacTest {

    private AppUserPrincipal principal(String role) {
        return new AppUserPrincipal(UUID.randomUUID(), UUID.randomUUID(), "person@example.com", role);
    }

    @Test
    @DisplayName("only OWNER and ADMIN are administrators")
    void adminRoles() {
        assertThat(principal("OWNER").isAdmin()).isTrue();
        assertThat(principal("ADMIN").isAdmin()).isTrue();
        assertThat(principal("APPROVER").isAdmin()).isFalse();
        assertThat(principal("ANALYST").isAdmin()).isFalse();
        assertThat(principal("VIEWER").isAdmin()).isFalse();
    }

    @Test
    @DisplayName("approval requires APPROVER, ADMIN or OWNER")
    void approvalRoles() {
        assertThat(principal("APPROVER").canApprove()).isTrue();
        assertThat(principal("ANALYST").canApprove()).isFalse();
        assertThat(principal("VIEWER").canApprove()).isFalse();
    }

    @Test
    @DisplayName("a viewer cannot write")
    void viewerCannotWrite() {
        assertThat(principal("VIEWER").canWrite()).isFalse();
        assertThat(principal("ANALYST").canWrite()).isTrue();
    }

    @Test
    @DisplayName("role ordering is monotonic")
    void roleOrdering() {
        assertThat(Role.OWNER.atLeast(Role.ADMIN)).isTrue();
        assertThat(Role.ADMIN.atLeast(Role.OWNER)).isFalse();
        assertThat(Role.APPROVER.atLeast(Role.ANALYST)).isTrue();
        assertThat(Role.VIEWER.atLeast(Role.ANALYST)).isFalse();
    }

    @Test
    @DisplayName("an unauthenticated call cannot resolve a principal")
    void noPrincipalThrows() {
        org.springframework.security.core.context.SecurityContextHolder.clearContext();
        assertThatThrownBy(CurrentUser::require).isInstanceOf(ApiException.class);
    }
}
