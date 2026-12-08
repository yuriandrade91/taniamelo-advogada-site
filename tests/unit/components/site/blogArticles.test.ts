import { describe, expect, it } from "vitest";
import {
  BLOG_ARTICLES,
  BLOG_CATEGORIES,
  BLOG_TITLE_SUFFIX,
  articleText,
  articleWordCount,
  findArticle,
  headingId,
  readingMinutes,
} from "@/components/site/blogArticles";

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const wordsIn = (text: string) => text.match(/\S+/g)?.length ?? 0;

/**
 * Promessa de resultado e oferta que capta clientela: o que o Provimento
 * 205/2021 da OAB veda na publicidade (arts. 3º e 6º).
 */
const FORBIDDEN_CLAIMS =
  /garantimos|resultado garantido|sucesso garantido|causa ganha|100% de (?:êxito|sucesso)|melhor advogad|consulta (?:gratuita|grátis)|avaliação (?:gratuita|grátis)|ganhe já|imperdível/i;

const isOfficialSource = (url: string) => {
  const { hostname } = new URL(url);
  return hostname.endsWith(".gov.br") || hostname.endsWith(".jus.br");
};

describe.each(BLOG_ARTICLES.map((article) => [article.slug, article] as const))(
  "guia %s",
  (_slug, article) => {
    it("tem <title> de 30 a 60 caracteres, com a palavra-chave principal", () => {
      const title = `${article.seoTitle}${BLOG_TITLE_SUFFIX}`;

      expect(title.length).toBeGreaterThanOrEqual(30);
      expect(title.length).toBeLessThanOrEqual(60);
      expect(normalize(article.seoTitle)).toContain(normalize(article.keywords[0]));
    });

    it("está numa das categorias do blog", () => {
      expect(BLOG_CATEGORIES.map(({ name }) => name)).toContain(article.category);
    });

    it("tem meta description de 120 a 160 caracteres", () => {
      expect(article.summary.length).toBeGreaterThanOrEqual(120);
      expect(article.summary.length).toBeLessThanOrEqual(160);
    });

    it("responde logo de cara: resposta rápida de 35 a 80 palavras, com a palavra-chave", () => {
      expect(wordsIn(article.answer)).toBeGreaterThanOrEqual(35);
      expect(wordsIn(article.answer)).toBeLessThanOrEqual(80);
      expect(normalize(article.answer)).toContain(normalize(article.keywords[0]));
    });

    it("tem profundidade: 900 palavras, 4 seções e 3 perguntas frequentes", () => {
      expect(articleWordCount(article)).toBeGreaterThanOrEqual(900);
      expect(article.sections.length).toBeGreaterThanOrEqual(4);
      expect(article.questions.length).toBeGreaterThanOrEqual(3);
      expect(readingMinutes(article)).toBeGreaterThanOrEqual(5);
    });

    it("tem títulos de seção únicos, que viram âncoras únicas", () => {
      const ids = article.sections.map((section) => headingId(section.heading));

      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.every((id) => id.length > 0)).toBe(true);
    });

    it("cita ao menos duas fontes oficiais, todas em https", () => {
      expect(article.sources.length).toBeGreaterThanOrEqual(2);
      expect(article.sources.every(({ url }) => url.startsWith("https://"))).toBe(true);
      expect(article.sources.filter(({ url }) => isOfficialSource(url)).length).toBeGreaterThanOrEqual(2);
    });

    it("liga a outros guias que existem", () => {
      const links = [
        ...article.related,
        ...article.sections.flatMap((section) => (section.see ? [section.see] : [])),
      ];

      expect(article.related.length).toBeGreaterThanOrEqual(2);
      expect(article.related.length).toBeLessThanOrEqual(3);
      for (const slug of links) {
        expect(findArticle(slug), `link para ${slug}`).toBeDefined();
        expect(slug).not.toBe(article.slug);
      }
    });

    it("tem datas válidas, e a atualização não é anterior à publicação", () => {
      for (const date of [article.publishedAt, article.updatedAt]) {
        expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(Number.isNaN(Date.parse(date))).toBe(false);
      }
      expect(article.updatedAt >= article.publishedAt).toBe(true);
    });

    it("monta tabelas com o mesmo número de colunas em todas as linhas", () => {
      for (const { table } of article.sections) {
        if (!table) continue;
        for (const row of table.rows) expect(row.length).toBe(table.head.length);
      }
    });

    it("não promete resultado nem oferece serviço gratuito", () => {
      expect(articleText(article)).not.toMatch(FORBIDDEN_CLAIMS);
    });
  },
);

describe("o blog", () => {
  it("tem endereços únicos, curtos e sem acento", () => {
    const slugs = BLOG_ARTICLES.map(({ slug }) => slug);

    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(slug.length).toBeLessThanOrEqual(60);
    }
  });

  it("não repete título nem description entre guias", () => {
    for (const field of ["title", "seoTitle", "summary"] as const) {
      const values = BLOG_ARTICLES.map((article) => article[field]);
      expect(new Set(values).size, field).toBe(values.length);
    }
  });

  it("tem guias em todas as categorias", () => {
    for (const { name } of BLOG_CATEGORIES) {
      expect(BLOG_ARTICLES.some((article) => article.category === name), name).toBe(true);
    }
  });

  it("gera âncoras legíveis a partir dos títulos", () => {
    expect(headingId("Requisitos da aposentadoria por idade em 2026")).toBe(
      "requisitos-da-aposentadoria-por-idade-em-2026",
    );
    expect(headingId("Ruído e EPI: os pontos que mais geram negativa")).toBe(
      "ruido-e-epi-os-pontos-que-mais-geram-negativa",
    );
  });
});
