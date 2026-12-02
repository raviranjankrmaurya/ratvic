package com.ratvic.api.config;

import com.ratvic.api.recon.engine.MatchingEngine;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class EngineConfig {
    /** The matching engine is a plain object on purpose: no Spring, no model, no I/O. */
    @Bean
    MatchingEngine matchingEngine() { return new MatchingEngine(); }
}
