import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { BLOG_ARTICLES } from "@/components/site/blogArticles";

const SITE = "https://taniameloadvogada.com.br";

describe("sitemap", () => {
  it("publica as páginas institucionais e legais com datas recentes", () => {
    const before = Date.now();
    const entries = sitemap().slice(0, 5);
    const after = Date.now();

    expect(entries.map(({ url }) => url)).toEqual([
      SITE,
      `${SITE}/sobre`,
      `${SITE}/contato`,
      `${SITE}/privacidade`,
      `${SITE}/termos`,
    ]);

    for (const entry of entries) {
      if (!(entry.lastModified instanceof Date)) {
        throw new Error("O sitemap precisa emitir lastModified como Date.");
      }
      expect(entry.lastModified.getTime()).toBeGreaterThanOrEqual(before);
      expect(entry.lastModified.getTime()).toBeLessThanOrEqual(after);
    }
  });

  it("publica o blog e cada guia com a data da última atualização do texto", () => {
    const entries = sitemap();
    const byUrl = new Map(entries.map((entry) => [entry.url, entry]));

    expect(byUrl.has(`${SITE}/blog`)).toBe(true);
    for (const article of BLOG_ARTICLES) {
      const entry = byUrl.get(`${SITE}/blog/${article.slug}`);
      expect(entry, article.slug).toBeDefined();
      expect(entry?.lastModified).toEqual(new Date(`${article.updatedAt}T12:00:00Z`));
    }
    expect(entries).toHaveLength(5 + 1 + BLOG_ARTICLES.length);
  });
});
