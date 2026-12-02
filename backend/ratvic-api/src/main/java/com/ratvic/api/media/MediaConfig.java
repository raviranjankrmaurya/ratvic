package com.ratvic.api.media;

import com.ratvic.api.config.RatvicProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class MediaConfig {
    private static final Logger log = LoggerFactory.getLogger(MediaConfig.class);

    /**
     * Chooses the object store from configuration. `r2` requires the Cloudflare credentials to
     * be present — the adapter fails fast at startup rather than at the first upload.
     */
    @Bean
    MediaStorage mediaStorage(RatvicProperties properties) {
        RatvicProperties.Media media = properties.media();
        boolean useR2 = media.provider() != null && media.provider().equalsIgnoreCase("r2");
        MediaStorage storage = useR2 ? new R2MediaStorage(media) : new LocalMediaStorage(media);
        log.info("Media storage provider: {}", storage.providerName());
        return storage;
    }

    @Bean
    ImagePipeline imagePipeline(RatvicProperties properties) {
        RatvicProperties.Media media = properties.media();
        List<MediaVariantFormat> formats = media.formats().stream()
                .map(String::toUpperCase)
                .map(MediaVariantFormat::valueOf)
                .toList();
        ImagePipeline pipeline = new ImagePipeline(media.widths(), formats, media.quality(),
                media.thumbnailWidth(), media.maxDimension());
        log.info("Media pipeline: formats={} writable={} widths={}", formats, pipeline.writableFormats(), media.widths());
        return pipeline;
    }
}
