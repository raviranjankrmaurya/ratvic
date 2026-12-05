package com.ratvic.api.security;

/**
 * What we need from a verified Clerk session: the subject, and an email when the session token
 * carries one. Everything else (organisation, role) stays in this platform's own database.
 */
public record ClerkIdentity(String subject, String email, String name) {}
