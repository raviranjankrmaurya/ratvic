package com.ratvic.api.campaign;

import com.ratvic.api.config.RatvicProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

/**
 * Resend delivery adapter. The API key is read from configuration and never leaves
 * the server; nothing about it is exposed to the front end.
 */
public class ResendEmailSender implements EmailSender {
    private static final Logger log = LoggerFactory.getLogger(ResendEmailSender.class);
    private final RestClient client;
    private final RatvicProperties properties;

    public ResendEmailSender(RatvicProperties properties) {
        this.properties = properties;
        this.client = RestClient.builder()
                .baseUrl("https://api.resend.com")
                .defaultHeader("Authorization", "Bearer " + properties.email().apiKey())
                .build();
    }

    @Override
    public String send(OutboundEmail email) {
        if (properties.email().apiKey() == null || properties.email().apiKey().isBlank()) {
            throw new IllegalStateException("RESEND_API_KEY is not configured");
        }
        Map<String, Object> payload = Map.of(
                "from", properties.email().from(),
                "to", List.of(email.to()),
                "subject", email.subject(),
                "html", email.html(),
                "text", email.text(),
                "reply_to", properties.email().replyTo(),
                "headers", Map.of("List-Unsubscribe", "<" + email.unsubscribeUrl() + ">"));

        Map<?, ?> response = client.post()
                .uri("/emails")
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .body(Map.class);

        if (response == null || response.get("id") == null) {
            throw new IllegalStateException("Resend did not return a message id");
        }
        log.info("Resend accepted message {}", response.get("id"));
        return String.valueOf(response.get("id"));
    }

    @Override
    public String providerName() { return "resend"; }
}
