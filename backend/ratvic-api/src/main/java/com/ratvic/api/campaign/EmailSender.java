package com.ratvic.api.campaign;

/** Delivery port. Resend in production; a logging implementation for local development. */
public interface EmailSender {
    /** @return the provider message id */
    String send(OutboundEmail email);

    String providerName();

    record OutboundEmail(String to, String subject, String html, String text, String unsubscribeUrl) {}
}
