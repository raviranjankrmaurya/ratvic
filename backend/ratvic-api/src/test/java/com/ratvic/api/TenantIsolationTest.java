package com.ratvic.api;

import com.ratvic.api.common.TenantContext;
import com.ratvic.api.recon.Invoice;
import com.ratvic.api.recon.ReconRepositories.InvoiceRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Proves isolation at both layers: the repository finders are organisation-scoped, and
 * PostgreSQL row-level security blocks a query that forgets the filter. A failure here
 * means one customer could read another customer's invoices.
 */
@SpringBootTest
// Runs wherever a Docker daemon is available (local dev, a runner with Docker) and is
// skipped — not failed — where it is not. A skipped isolation test is a missing proof, not
// a passing one: run this suite before any release that touches tenancy.
@Testcontainers(disabledWithoutDocker = true)
class TenantIsolationTest {

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("ratvic").withUsername("ratvic").withPassword("ratvic");

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("ratvic.ai.enabled", () -> "false");
    }

    @Autowired InvoiceRepository invoices;
    @Autowired JdbcTemplate jdbc;

    private UUID seedOrganisation() {
        UUID orgId = UUID.randomUUID();
        jdbc.update("insert into organisations (id, name, slug) values (?, ?, ?)", orgId, "Org " + orgId, "org-" + orgId);
        jdbc.update("insert into vendors (id, org_id, code, name) values (?, ?, ?, ?)",
                UUID.randomUUID(), orgId, "V-" + orgId.toString().substring(0, 6), "Vendor");
        return orgId;
    }

    private UUID seedInvoice(UUID orgId, String reference) {
        UUID vendorId = jdbc.queryForObject("select id from vendors where org_id = ?", UUID.class, orgId);
        UUID invoiceId = UUID.randomUUID();
        jdbc.update("""
                     insert into invoices (id, org_id, reference, vendor_id, stated_total, stated_tax)
                     values (?, ?, ?, ?, 1000.00, 180.00)
                     """, invoiceId, orgId, reference, vendorId);
        return invoiceId;
    }

    @Test
    @Transactional
    @DisplayName("a scoped finder cannot read another organisation's invoice")
    void scopedFinderIsIsolated() {
        UUID orgA = seedOrganisation();
        UUID orgB = seedOrganisation();
        UUID invoiceA = seedInvoice(orgA, "INV-A-1");

        TenantContext.set(orgB);
        assertThat(invoices.findByIdAndOrgId(invoiceA, orgB)).isEmpty();

        TenantContext.set(orgA);
        assertThat(invoices.findByIdAndOrgId(invoiceA, orgA)).isPresent();
    }

    @Test
    @Transactional
    @DisplayName("row-level security blocks an unscoped query for another tenant")
    void rowLevelSecurityBlocksUnscopedQuery() {
        UUID orgA = seedOrganisation();
        UUID orgB = seedOrganisation();
        seedInvoice(orgA, "INV-A-2");

        // Simulate the RLS session variable for organisation B, then count every invoice.
        jdbc.queryForObject("select set_config('ratvic.org_id', ?, true)", String.class, orgB.toString());
        Long visible = jdbc.queryForObject("select count(*) from invoices", Long.class);

        assertThat(visible).isZero();
    }

    @Test
    @Transactional
    @DisplayName("an invoice insert is rejected when it claims another organisation")
    void insertCrossTenantRejected() {
        UUID orgA = seedOrganisation();
        UUID orgB = seedOrganisation();
        UUID vendorB = jdbc.queryForObject("select id from vendors where org_id = ?", UUID.class, orgB);
        jdbc.queryForObject("select set_config('ratvic.org_id', ?, true)", String.class, orgB.toString());

        assertThat(orgA).isNotEqualTo(orgB);
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> jdbc.update("""
                insert into invoices (id, org_id, reference, vendor_id, stated_total, stated_tax)
                values (?, ?, 'INV-X', ?, 10.00, 1.00)
                """, UUID.randomUUID(), orgA, vendorB)).isInstanceOf(Exception.class);
    }
}
