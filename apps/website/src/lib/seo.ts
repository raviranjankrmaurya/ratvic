import { useEffect } from "react";
import { site } from "@/content/site";

type Meta = { title: string; description: string; path: string; image?: string; type?: "website" | "article"; noindex?: boolean };

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/** Per-route SEO. Runs on mount and on route change; restores nothing because each route sets its own. */
export function usePageMeta({ title, description, path, image, type = "website", noindex }: Meta) {
  useEffect(() => {
    const fullTitle = title.includes("RATVIC") ? title : `${title} — RATVIC`;
    document.title = fullTitle;
    setMeta("name", "description", description);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", description);
    setMeta("property", "og:type", type);
    setMeta("property", "og:url", `${site.url}${path}`);
    setMeta("property", "og:image", image ?? `${site.url}/assets/images/og-default.webp`);
    setMeta("name", "twitter:title", fullTitle);
    setMeta("name", "twitter:description", description);
    setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow");

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = `${site.url}${path}`;
  }, [title, description, path, image, type, noindex]);
}
