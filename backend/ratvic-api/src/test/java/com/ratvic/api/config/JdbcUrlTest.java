package com.ratvic.api.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JdbcUrlTest {

    @Test
    @DisplayName("a Neon libpq URL gains the jdbc prefix")
    void prefixesLibpqUrl() {
        assertThat(JdbcUrl.normalise(
                "postgresql://ratvic_app:secret@ep-cool-123-pooler.ap-southeast-1.aws.neon.tech/ratvic?sslmode=require"))
                .isEqualTo("jdbc:postgresql://ratvic_app:secret@ep-cool-123-pooler.ap-southeast-1.aws.neon.tech/ratvic?sslmode=require");
    }

    @Test
    @DisplayName("the postgres:// alias is rewritten to postgresql")
    void rewritesPostgresAlias() {
        assertThat(JdbcUrl.normalise("postgres://user:pass@host:5432/db"))
                .isEqualTo("jdbc:postgresql://user:pass@host:5432/db");
    }

    @Test
    @DisplayName("an already-correct JDBC URL is left alone")
    void keepsJdbcUrl() {
        String url = "jdbc:postgresql://localhost:5432/ratvic?sslmode=prefer";
        assertThat(JdbcUrl.normalise(url)).isEqualTo(url);
        assertThat(JdbcUrl.needsNormalisation(url)).isFalse();
    }

    @Test
    @DisplayName("whitespace from a copy-paste is trimmed")
    void trimsWhitespace() {
        assertThat(JdbcUrl.normalise("  postgresql://host/db  ")).isEqualTo("jdbc:postgresql://host/db");
    }

    @Test
    @DisplayName("null and blank are passed through so the default applies")
    void handlesNullAndBlank() {
        assertThat(JdbcUrl.normalise(null)).isNull();
        assertThat(JdbcUrl.normalise("   ")).isEmpty();
        assertThat(JdbcUrl.needsNormalisation(null)).isFalse();
    }
}
