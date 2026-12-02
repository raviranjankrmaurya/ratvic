import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Deployment-configuration tests.
 *
 * These guard the one thing that silently breaks a deploy: the environment contract
 * drifting between what the application reads (application.yml), what the platform is told
 * to ask for (render.yaml) and what a human is told to fill in (.env.example). They also
 * assert the architectural decision behind this configuration — the database and cache are
 * external services, not Render-managed resources.
 */
// vitest runs with the repository root as cwd; import.meta.url is unreliable under jsdom.
const read = (relativePath: string) => readFileSync(resolve(process.cwd(), relativePath), "utf8");

const render = read("render.yaml");
/** Comments carry documentation examples (a sample JDBC URL); assertions run on config only. */
const renderConfig = render
  .split("\n")
  .filter((line) => !line.trim().startsWith("#"))
  .join("\n");
const appYml = read("backend/ratvic-api/src/main/resources/application.yml");
const envExample = read("infrastructure/.env.example");
const deployDoc = read("docs/DEPLOY-RENDER.md");
const dockerfile = read("backend/ratvic-api/Dockerfile");

const placeholders = [...new Set([...appYml.matchAll(/\$\{([A-Z0-9_]+)/g)].map((m) => m[1]))].sort();

describe("render.yaml topology", () => {
  it("declares no Render-managed database or Redis", () => {
    expect(renderConfig).not.toMatch(/^databases:/m);
    expect(renderConfig).not.toMatch(/^\s*-?\s*type:\s*redis/m);
    expect(renderConfig).not.toMatch(/fromDatabase/);
    expect(renderConfig).not.toMatch(/fromService/);
  });

  it("declares the API plus exactly four static front ends", () => {
    for (const name of ["ratvic-api", "ratvic-website", "ratvic-app", "ratvic-console", "ratvic-crm"]) {
      expect(render, `missing service ${name}`).toContain(`name: ${name}`);
    }
    expect((render.match(/runtime: static/g) ?? []).length).toBe(4);
    expect((render.match(/runtime: docker/g) ?? []).length).toBe(1);
  });

  it("keeps the persistent document disk and gates traffic on readiness", () => {
    expect(render).toContain("mountPath: /var/ratvic/documents");
    expect(render).toContain("healthCheckPath: /actuator/health/readiness");
  });

  it("generates the JWT secret instead of shipping one", () => {
    expect(render).toMatch(/RATVIC_JWT_SECRET\s*\n\s*generateValue:\s*true/);
    expect(renderConfig).not.toMatch(/jwt-secret:\s*\S+/);
  });

  it("never contains a literal credential or connection string", () => {
    expect(renderConfig).not.toMatch(/postgres(ql)?:\/\//);
    expect(renderConfig).not.toMatch(/rediss?:\/\//);
    expect(renderConfig).not.toMatch(/password:\s*["']?[A-Za-z0-9]{6,}/i);
  });

  it("passes VITE_API_BASE_URL to every front end as a prompted value", () => {
    expect((render.match(/VITE_API_BASE_URL/g) ?? []).length).toBe(4);
    expect(renderConfig).not.toMatch(/VITE_API_BASE_URL\s*\n\s*value:/);
  });

  it("requires the external database and cache values to be entered, not defaulted", () => {
    for (const key of [
      "RATVIC_DB_URL",
      "RATVIC_DB_USER",
      "RATVIC_DB_PASSWORD",
      "RATVIC_REDIS_HOST",
      "RATVIC_REDIS_PORT",
      "RATVIC_REDIS_PASSWORD",
    ]) {
      expect(render, `${key} must be sync: false`).toMatch(new RegExp(`${key}\\s*\\n\\s*sync:\\s*false`));
    }
  });
});

describe("Spring Boot configuration", () => {
  it("builds a TLS-enforcing JDBC URL and keeps a pooler-friendly pool", () => {
    expect(appYml).toMatch(/sslmode=\$\{RATVIC_DB_SSLMODE:prefer\}/);
    expect(appYml).toContain("maximum-pool-size: ${RATVIC_DB_POOL_MAX:10}");
  });

  it("supports Redis TLS and AUTH from the environment", () => {
    expect(appYml).toMatch(/ssl:\s*\n\s*enabled: \$\{RATVIC_REDIS_SSL:false\}/);
    expect(appYml).toContain("password: ${RATVIC_REDIS_PASSWORD:}");
    expect(appYml).toContain("username: ${RATVIC_REDIS_USERNAME:}");
  });

  it("gates readiness on the database and excludes the unused cache", () => {
    expect(appYml).toMatch(/readiness:\s*\n\s*include: readinessState,db/);
    expect(appYml).not.toMatch(/include: readinessState,db,redis/);
  });

  it("uses liveness for the container health check", () => {
    expect(dockerfile).toContain("/actuator/health/liveness");
  });
});

describe("environment contract", () => {
  it("documents every variable the application reads", () => {
    const platformInjected = new Set(["PORT"]);
    const undocumented = placeholders.filter((v) => !platformInjected.has(v) && !envExample.includes(v));
    expect(undocumented).toEqual([]);
  });

  it("asks the platform for every secret-bearing variable", () => {
    const secrets = placeholders.filter((v) => /PASSWORD|SECRET|API_KEY|DB_URL|REDIS_HOST|REDIS_PORT|CORS/.test(v));
    const missing = secrets.filter((v) => !render.includes(v));
    expect(missing).toEqual([]);
  });

  it("documents the external-service setup in the deployment guide", () => {
    for (const phrase of ["Neon", "sslmode=require", "RATVIC_REDIS_SSL", "VITE_API_BASE_URL", "RATVIC_CORS_ORIGINS"]) {
      expect(deployDoc, `deployment guide missing ${phrase}`).toContain(phrase);
    }
  });
});
