package com.ratvic.api.agent;

/**
 * One internal interface for model access. Swapping providers, or pointing at a
 * self-hosted model, does not change any caller.
 */
public interface AiGateway {
    boolean isAvailable();
    String complete(String systemPrompt, String userContent);
}
