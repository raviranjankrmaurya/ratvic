package com.ratvic.api.campaign;

import com.ratvic.api.config.RatvicProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.UUID;

/**
 * Chooses the delivery adapter from configuration. Without a Resend key the platform
 * uses a logging sender that records intent and never claims a provider accepted a
 * message — so a local run cannot be mistaken for a delivered campaign.
 */
@Configuration
public class EmailSenderConfig {
    private static final Logger log = LoggerFactory.getLogger(EmailSenderConfig.class);

    @Bean
    EmailSender emailSender(RatvicProperties properties) {
        String apiKey = properties.email().apiKey();
        if (apiKey != null && !apiKey.isBlank()) {
            log.info("Email delivery: Resend");
            return new ResendEmailSender(properties);
        }
        log.warn("Email delivery: development logging sender (RESEND_API_KEY is not set). No message leaves the process.");
        return new EmailSender() {
            @Override
            public String send(OutboundEmail email) {
                log.info("[dev-email] to={} subject={} unsubscribe={}", email.to(), email.subject(), email.unsubscribeUrl());
                return "dev-" + UUID.randomUUID();
            }

            @Override
            public String providerName() { return "logging"; }
        };
    }
}
