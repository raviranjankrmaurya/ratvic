package com.ratvic.api.publicapi;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The monitor endpoint must stay dependency-free: a plain object, no Spring context, no
 * repository. If someone later injects a DataSource into it, this test still passes but the
 * "no database" promise is broken — that is what the constructor signature guards.
 */
class PingControllerTest {

    @Test
    @DisplayName("returns 200 OK with the body the monitor greps for")
    void returnsOk() {
        var response = new PingController().ping();

        assertThat(response.getStatusCode().value()).isEqualTo(200);
        assertThat(response.getBody()).isEqualTo("OK");
        assertThat(response.getHeaders().getCacheControl()).contains("no-store");
        assertThat(response.getHeaders().getFirst("X-Ratvic-Ping")).isEqualTo("ok");
    }

    @Test
    @DisplayName("the controller has no collaborators, so a probe cannot reach the database")
    void hasNoCollaborators() {
        assertThat(PingController.class.getDeclaredFields()).isEmpty();
        assertThat(PingController.class.getDeclaredConstructors()[0].getParameterCount()).isZero();
    }
}
