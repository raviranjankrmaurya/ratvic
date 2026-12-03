package com.ratvic.api.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AssignableTypeFilter;
import org.springframework.data.repository.Repository;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Spring Data only registers repository interfaces it can treat as independent types. A
 * repository nested inside a container class compiles happily and is then invisible to the
 * container — the application starts, fails on the first missing bean, and no unit test
 * notices. This test fails the build instead.
 */
class RepositoryRegistrationTest {

    @Test
    @DisplayName("every repository interface is top-level, so Spring Data can register it")
    void repositoriesAreTopLevel() {
        ClassPathScanningCandidateComponentProvider scanner =
                new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AssignableTypeFilter(Repository.class));

        List<String> names = scanner.findCandidateComponents("com.ratvic.api").stream()
                .map(component -> component.getBeanClassName())
                .toList();

        assertThat(names).as("repository interfaces found").hasSizeGreaterThanOrEqualTo(25);
        assertThat(names)
                .as("nested repositories are invisible to Spring Data — move them to their own file")
                .noneMatch(name -> name.contains("$"));
    }
}
