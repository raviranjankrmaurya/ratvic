package com.ratvic.api.publicapi;

import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Liveness probe for external monitors (UptimeRobot and friends).
 *
 * <p>Deliberately touches nothing: no database, no Redis, no authentication, no request body.
 * Pointing a monitor at {@code /actuator/health} instead would run the aggregate health
 * indicators — including the database one — every few minutes, which wakes a scale-to-zero
 * Postgres compute and spends its monthly CU-hours for no reason. This endpoint keeps the web
 * process warm while the database stays asleep.
 */
@RestController
public class PingController {

    @GetMapping(value = "/ping", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> ping() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header("X-Ratvic-Ping", "ok")
                .body("OK");
    }
}
