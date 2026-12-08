import { describe, expect, it } from "vitest";
import { GET } from "@/app/(site)/blog/feed.xml/route";
import { BLOG_ARTICLES } from "@/components/site/blogArticles";

describe("RSS do blog", () => {
  it("lista todos os guias com link, data e descrição, como RSS 2.0", async () => {
    const response = GET();
    const xml = await response.text();

    expect(response.headers.get("Content-Type")).toBe("application/rss+xml; charset=utf-8");
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml.match(/<item>/g)).toHaveLength(BLOG_ARTICLES.length);
    for (const { slug } of BLOG_ARTICLES) {
      expect(xml).toContain(`<link>https://taniameloadvogada.com.br/blog/${slug}</link>`);
    }
    expect(xml).toContain("<pubDate>Tue, 01 Dec 2026 12:00:00 GMT</pubDate>");
  });

  it("escapa caracteres especiais do texto", async () => {
    const xml = await GET().text();

    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;)/);
  });
});
