import { describe, expect, it } from "vitest";
import { BLOG_ARTICLES } from "@/components/site/blogArticles";
import {
  getArticleStructuredData,
  getBlogStructuredData,
  toJsonLd,
} from "@/components/site/blogStructuredData";

const [article] = BLOG_ARTICLES;
const url = `https://taniameloadvogada.com.br/blog/${article.slug}`;

const nodeOfType = (graph: readonly Record<string, unknown>[], type: string) =>
  graph.find((node) => node["@type"] === type);

describe("dados estruturados do guia", () => {
  const graph = getArticleStructuredData(article)["@graph"] as Record<string, unknown>[];

  it("descreve o BlogPosting com o que o Google pede para artigos", () => {
    const post = nodeOfType(graph, "BlogPosting");

    expect(post).toMatchObject({
      headline: article.title,
      url,
      datePublished: `${article.publishedAt}T09:00:00-03:00`,
      dateModified: `${article.updatedAt}T09:00:00-03:00`,
      author: { "@type": "Organization", name: "Tânia Melo Advocacia Previdenciária" },
    });
    expect(post?.image).toEqual(
      ["16x9", "4x3", "1x1"].map((ratio) =>
        expect.objectContaining({
          url: `https://taniameloadvogada.com.br/photos/blog/justice-${ratio}.jpg`,
        }),
      ),
    );
    expect(String(post?.headline).length).toBeLessThanOrEqual(110);
  });

  it("monta a trilha Início › Blog › guia, com posições em ordem", () => {
    const breadcrumb = nodeOfType(graph, "BreadcrumbList") as {
      itemListElement: { position: number; item: string }[];
    };

    expect(breadcrumb.itemListElement.map(({ position, item }) => [position, item])).toEqual([
      [1, "https://taniameloadvogada.com.br/"],
      [2, "https://taniameloadvogada.com.br/blog"],
      [3, url],
    ]);
  });

  it("leva todas as perguntas frequentes para o FAQPage", () => {
    const faq = nodeOfType(graph, "FAQPage") as { mainEntity: unknown[] };

    expect(faq.mainEntity).toHaveLength(article.questions.length);
  });
});

describe("dados estruturados do blog", () => {
  it("lista todos os guias", () => {
    const [blog] = getBlogStructuredData("descrição")["@graph"] as { blogPost?: unknown[] }[];

    expect(blog.blogPost).toHaveLength(BLOG_ARTICLES.length);
  });
});

describe("toJsonLd", () => {
  it("não deixa o texto fechar a tag <script>", () => {
    expect(toJsonLd({ text: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
});
