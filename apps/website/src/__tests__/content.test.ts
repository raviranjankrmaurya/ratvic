import { describe, expect, it } from "vitest";
import { services, getService } from "@/content/services";
import { industries, getIndustry } from "@/content/industries";
import { caseStudies, getCaseStudy } from "@/content/caseStudies";
import { articles, getArticle } from "@/content/articles";
import { reconciliation } from "@/content/solutions";
import { assets } from "@/content/assets.generated";
import { primaryNav, footerColumns } from "@/content/site";
import { contactSchema, consultationSchema } from "@ratvic/validation";

/**
 * Content integrity tests. These catch the failure mode a marketing site actually has:
 * a link that points nowhere, a slug that no route resolves, or an image key that was
 * renamed and silently stopped loading.
 */
describe("content integrity", () => {
  it("every service has a unique slug and a resolvable image", () => {
    const slugs = services.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const service of services) {
      expect(Object.keys(assets)).toContain(service.image);
      expect(service.capabilities.length).toBeGreaterThan(2);
      expect(service.faqs.length).toBeGreaterThan(0);
    }
  });

  it("every industry image and related service resolves", () => {
    for (const industry of industries) {
      expect(Object.keys(assets)).toContain(industry.image);
      for (const slug of industry.relatedServices) {
        expect(getService(slug), `missing service ${slug} for ${industry.slug}`).toBeDefined();
      }
    }
  });

  it("case studies are labelled and never claim measured client results", () => {
    for (const study of caseStudies) {
      expect(["Concept Project", "Product Demonstration"]).toContain(study.status);
      expect(study.outcome.measured).toBe(false);
      expect(study.limitations.length).toBeGreaterThan(0);
    }
  });

  it("articles resolve by slug and declare a reading time", () => {
    for (const article of articles) {
      expect(getArticle(article.slug)).toBeDefined();
      expect(article.readingTime).toMatch(/min read/);
      expect(Object.keys(assets)).toContain(article.image);
    }
  });

  it("the reconciliation workflow is complete and ordered", () => {
    const ids = reconciliation.steps.map((step) => step.id);
    expect(ids).toEqual(["po", "invoice", "extract", "match", "exception", "approval"]);
    for (const step of reconciliation.steps) {
      expect(step.output.length).toBeGreaterThan(0);
      expect(step.detail.length).toBeGreaterThan(30);
    }
  });

  it("every internal navigation target is a known route", () => {
    const known = new Set([
      "/", "/about", "/services", "/solutions", "/industries", "/case-studies", "/insights",
      "/contact", "/book-consultation", "/privacy", "/terms",
    ]);
    const prefixes = ["/services/", "/solutions/", "/industries/", "/case-studies/", "/insights/"];
    const check = (to: string) => {
      const [path] = to.split("#");
      if (known.has(path)) return true;
      if (prefixes.some((prefix) => path.startsWith(prefix))) return true;
      return path.startsWith("mailto:") || path.startsWith("tel:") || path.startsWith("http");
    };
    for (const item of primaryNav) {
      expect(check(item.to), `nav ${item.to}`).toBe(true);
      for (const column of item.mega ?? []) {
        for (const link of column.items) expect(check(link.to), `mega ${link.to}`).toBe(true);
      }
    }
    for (const column of footerColumns) {
      for (const link of column.links) expect(check(link.to), `footer ${link.to}`).toBe(true);
    }
  });

  it("service detail routes resolve for every service slug", () => {
    for (const service of services) expect(getService(service.slug)?.slug).toBe(service.slug);
    expect(getIndustry("manufacturing")?.title).toBe("Manufacturing");
    expect(getCaseStudy("three-way-match-concept")?.status).toBe("Concept Project");
  });
});

describe("form validation", () => {
  it("rejects an enquiry without consent or context", () => {
    const result = contactSchema.safeParse({
      name: "A",
      email: "not-an-email",
      company: "",
      interest: "reconciliation",
      message: "too short",
      consent: false,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path[0]);
      expect(fields).toContain("name");
      expect(fields).toContain("email");
      expect(fields).toContain("message");
      expect(fields).toContain("consent");
    }
  });

  it("accepts a complete consultation request", () => {
    const result = consultationSchema.safeParse({
      name: "Priya Raman",
      email: "priya@company.com",
      company: "Deccan Fabricators",
      role: "Head of Finance Operations",
      teamSize: "201-1000",
      focus: "invoice-reconciliation",
      preferredDate: "2026-12-10",
      preferredTime: "11:00",
      context: "We reconcile around 900 invoices a month against purchase orders in SAP.",
      consent: true,
    });
    expect(result.success).toBe(true);
  });
});
