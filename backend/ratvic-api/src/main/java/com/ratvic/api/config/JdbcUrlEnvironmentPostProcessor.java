package com.ratvic.api.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.util.Map;

/**
 * Rewrites a libpq-style database URL into JDBC form before the DataSource is created.
 * Runs early enough that Hikari, Flyway and Hibernate all see the corrected value.
 */
public class JdbcUrlEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {
    private static final Logger log = LoggerFactory.getLogger(JdbcUrlEnvironmentPostProcessor.class);
    private static final String KEY = "spring.datasource.url";

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String configured = environment.getProperty(KEY);
        if (!JdbcUrl.needsNormalisation(configured)) return;

        String normalised = JdbcUrl.normalise(configured);
        environment.getPropertySources().addFirst(new MapPropertySource("ratvicJdbcUrl", Map.of(KEY, normalised)));
        log.warn("spring.datasource.url was not a JDBC URL; prefixed it automatically. "
                + "Host is preserved, credentials are not logged.");
    }

    @Override
    public int getOrder() {
        // After config data (application.yml, env vars) is loaded, before auto-configuration.
        return Ordered.LOWEST_PRECEDENCE;
    }
}
