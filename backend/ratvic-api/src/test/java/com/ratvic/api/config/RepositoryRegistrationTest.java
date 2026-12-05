package com.ratvic.api.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.data.repository.Repository;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Spring Data only registers repository interfaces it treats as independent types. A repository
 * nested inside a container class compiles happily and is then invisible to the container: the
 * application starts, fails on the first missing bean, and no unit test notices. That is exactly
 * how a deploy reached production, so this test fails the build instead.
 *
 * <p>Scans the compiled classes directly rather than relying on the annotation metadata reader,
 * which does not resolve generically-parameterised supertypes reliably.
 */
class RepositoryRegistrationTest {

    @Test
    @DisplayName("no two repositories share a simple name, which would collide as bean names")
    void repositoryBeanNamesAreUnique() throws Exception {
        List<String> simpleNames = scanRepositories().stream()
                .map(Class::getSimpleName)
                .toList();

        assertThat(simpleNames).as("repository simple names").doesNotHaveDuplicates();
    }

    @Test
    @DisplayName("no two components share a simple name, which would collide as bean names")
    void componentBeanNamesAreUnique() throws Exception {
        List<String> names = scanAllClasses().stream()
                .filter(type -> type.isAnnotationPresent(Component.class))
                .map(Class::getSimpleName)
                .toList();

        assertThat(names).as("component bean names").doesNotHaveDuplicates();
    }

    @Test
    @DisplayName("every repository interface is top-level, so Spring Data can register it")
    void repositoriesAreTopLevel() throws Exception {
        List<String> repositories = scanRepositories().stream().map(Class::getName).toList();

        assertThat(repositories).as("repository interfaces found").hasSizeGreaterThanOrEqualTo(25);
        assertThat(repositories)
                .as("nested repositories are invisible to Spring Data — give each one its own file")
                .noneMatch(name -> name.contains("$"));
    }

    /** Every compiled interface in the API package that extends Spring Data's Repository. */
    private List<Class<?>> scanRepositories() throws Exception {
        return scanAllClasses().stream()
                .filter(type -> type.isInterface() && Repository.class.isAssignableFrom(type))
                .toList();
    }

    /** Every class in the API package that the test JVM can load. */
    private List<Class<?>> scanAllClasses() throws Exception {
        List<Class<?>> found = new ArrayList<>();

        Resource[] resources = new PathMatchingResourcePatternResolver()
                .getResources("classpath*:com/ratvic/api/**/*.class");
        assertThat(resources).as("compiled classes visible to the test").isNotEmpty();

        for (Resource resource : resources) {
            String path = resource.getURL().getPath();
            int start = path.indexOf("com/ratvic/api");
            if (start < 0 || !path.endsWith(".class")) continue;

            String className = path.substring(start, path.length() - ".class".length()).replace('/', '.');
            Class<?> type;
            try {
                type = Class.forName(className, false, getClass().getClassLoader());
            } catch (Throwable ignored) {
                continue; // a class that cannot be loaded cannot be a repository either
            }
            found.add(type);
        }
        return found;
    }
}
