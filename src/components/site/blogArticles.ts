import { publicRoutes } from "@/constants/paths/routes";
import cmsArticles from "./blog/cmsArticles.json";
import cmsCategories from "./blog/cmsCategories.json";

/**
 * O blog do escritório: um guia para cada assunto que o site já apresenta —
 * os benefícios, as áreas de atuação e as dúvidas frequentes.
 *
 * Os guias são escritos no WordPress (docs/CMS.md): o site só os desenha.
 *
 * Todo guia tem o mesmo desenho, que é o que o Google pede em assunto de
 * dinheiro e direitos (YMYL): a resposta direta antes de tudo, regras com
 * número e data, passo a passo, perguntas frequentes e fontes oficiais. As
 * regras de forma — tamanho do título e da descrição, mínimo de palavras,
 * fontes, links internos e nenhuma promessa de resultado (Provimento
 * 205/2021 da OAB) — são conferidas em
 * `tests/unit/components/site/blogArticles.test.ts`; o HTML publicado, por
 * `scripts/audit-site.mjs`.
 *
 * O conteúdo é informativo e precisa da revisão do escritório antes de ir ao
 * ar: regras previdenciárias mudam, e quem responde por elas é a advogada.
 */

export type BlogCategory = {
  name: string;
  /** O texto de abertura da categoria no índice: a "Descrição" dela no WordPress. */
  description: string;
};

/**
 * As categorias do WordPress que têm guia publicado, na ordem em que foram
 * criadas, baixadas por `pnpm cms:pull` para `cmsCategories.json`.
 */
export const BLOG_CATEGORIES = cmsCategories as readonly BlogCategory[];

export type BlogTable = {
  caption: string;
  head: readonly string[];
  rows: readonly (readonly string[])[];
};

export type BlogSection = {
  heading: string;
  paragraphs: readonly string[];
  table?: BlogTable;
  steps?: readonly string[];
  bullets?: readonly string[];
  note?: string;
  /** Outro guia do blog que aprofunda a seção — o link interno que liga os assuntos. */
  see?: string;
};

export type BlogArticle = {
  slug: string;
  /** O nome de uma das `BLOG_CATEGORIES`. */
  category: string;
  /** O H1: o assunto como a pessoa procura, com o que ela vai encontrar. */
  title: string;
  /** O `<title>`: palavra-chave primeiro; com o sufixo, cabe em 60 caracteres. */
  seoTitle: string;
  /** A meta description e o resumo dos cartões: de 120 a 160 caracteres. */
  summary: string;
  /** A primeira é a principal: aparece no `<title>` e na resposta rápida. */
  keywords: readonly string[];
  /** AAAA-MM-DD. */
  publishedAt: string;
  updatedAt: string;
  /** A resposta rápida: o que a pessoa veio saber, antes de qualquer contexto. */
  answer: string;
  introduction: readonly string[];
  sections: readonly BlogSection[];
  conclusion: string;
  questions: readonly { question: string; answer: string }[];
  sources: readonly { label: string; url: string }[];
  related: readonly string[];
};

export const BLOG_TITLE_SUFFIX = " | Tânia Melo";

export const BLOG_FEED_PATH = `${publicRoutes.blog}/feed.xml`;

/**
 * Os guias do WordPress, baixados por `pnpm cms:pull` para `cmsArticles.json`
 * — a cópia versionada é a última baixada, para teste e build rodarem sem o
 * CMS. Na ordem da data de publicação: é a ordem do blog e do anterior/próximo.
 * O JSON não carrega o tipo — a categoria chega como texto —, e quem confere
 * é o teste de regras.
 */
export const BLOG_ARTICLES = cmsArticles as readonly BlogArticle[];

/** A atualização mais recente entre os guias: a data do índice, do sitemap e do RSS. */
export const BLOG_UPDATED_AT = BLOG_ARTICLES.reduce(
  (latest, { updatedAt }) => (updatedAt > latest ? updatedAt : latest),
  "",
);

export const blogPath = (slug: string) => `${publicRoutes.blog}/${slug}`;

export const findArticle = (slug: string) =>
  BLOG_ARTICLES.find((article) => article.slug === slug);

/** Todo o texto que a página mostra do guia, na ordem de leitura. */
export function articleText(article: BlogArticle) {
  return [
    article.title,
    article.summary,
    article.answer,
    ...article.introduction,
    ...article.sections.flatMap((section) => [
      section.heading,
      ...section.paragraphs,
      ...(section.table
        ? [section.table.caption, ...section.table.head, ...section.table.rows.flat()]
        : []),
      ...(section.steps ?? []),
      ...(section.bullets ?? []),
      section.note ?? "",
    ]),
    article.conclusion,
    ...article.questions.flatMap(({ question, answer }) => [question, answer]),
  ].join(" ");
}

export const articleWordCount = (article: BlogArticle) =>
  articleText(article).match(/\S+/g)?.length ?? 0;

/** Minutos de leitura, a 200 palavras por minuto. */
export const readingMinutes = (article: BlogArticle) =>
  Math.max(1, Math.ceil(articleWordCount(article) / 200));

/** O id de um título para a âncora: sem acento, minúsculo, com hífens — `#requisitos-em-2026`. */
export const headingId = (heading: string) =>
  heading
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const ARTICLE_DATE = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** "2026-12-01" → "1 de dezembro de 2026". */
export const formatArticleDate = (date: string) =>
  ARTICLE_DATE.format(new Date(`${date}T12:00:00Z`));
