package com.ratvic.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * RATVIC platform API.
 *
 * <p>A modular monolith: one deployable, with modules separated by package and by
 * explicit service boundaries (auth, organisation, crm, reconciliation, documents,
 * agents, campaigns, audit, analytics, cms). Microservices are deliberately not
 * used — see docs/ARCHITECTURE.md for the reasoning and the extraction path if a
 * real scaling requirement appears.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class RatvicApiApplication {
    public static void main(String[] args) {
        SpringApplication.run(RatvicApiApplication.class, args);
    }
}
