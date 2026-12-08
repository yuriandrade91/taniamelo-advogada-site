import { publicRoutes } from "@/constants/paths/routes";
import { SITE_URL } from "@/constants/site";
import {
  BLOG_ARTICLES,
  articleWordCount,
  blogPath,
  type BlogArticle,
} from "./blogArticles";
import { SITE_NAME } from "./siteContent";
import { SITE_LOGO_URL, SITE_ORGANIZATION_ID } from "./siteStructuredData";

/** A imagem de compartilhamento do blog: 1920 × 1024, acima dos 1200 px de largura que o Google pede. */
export const BLOG_IMAGE = {
  path: "/photos/justice-sculpture.jpg",
  width: 1920,
  height: 1024,
  alt: "Escultura da balança da Justiça iluminada em uma sala azul",
};

/**
 * A mesma foto nas três proporções que o Google recomenda para artigo (16:9,
 * 4:3 e 1:1, todas acima de 50 mil pixels): ele escolhe a que cabe em cada
 * vitrine. Cortadas à direita, onde está a balança — o corte no centro a partia.
 */
const ARTICLE_IMAGES = [
  { path: "/photos/blog/justice-16x9.jpg", width: 1820, height: 1024 },
  { path: "/photos/blog/justice-4x3.jpg", width: 1365, height: 1024 },
  { path: "/photos/blog/justice-1x1.jpg", width: 1024, height: 1024 },
];

export const BLOG_URL = `${SITE_URL}${publicRoutes.blog}`;

const BLOG_ID = `${BLOG_URL}#blog`;

export const articleUrl = (slug: string) => `${SITE_URL}${blogPath(slug)}`;

/** Com fuso: sem ele, o Google lê a hora em UTC e a data pode virar o dia anterior. */
const isoDateTime = (date: string) => `${date}T09:00:00-03:00`;

/**
 * Autor e editor: o escritório. O guia ainda não tem revisão assinada por
 * pessoa — quando tiver, o autor passa a ser a advogada, com o número da OAB.
 */
const OFFICE = {
  "@type": "Organization",
  "@id": SITE_ORGANIZATION_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: { "@type": "ImageObject", url: SITE_LOGO_URL },
};

const HOME_CRUMB = { name: "Início", url: `${SITE_URL}/` };
const BLOG_CRUMB = { name: "Blog", url: BLOG_URL };

const breadcrumb = (items: readonly { name: string; url: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});

/** O guia, o caminho até ele e as perguntas frequentes, num grafo só. */
export function getArticleStructuredData(article: BlogArticle) {
  const url = articleUrl(article.slug);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#artigo`,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        url,
        headline: article.title,
        description: article.summary,
        image: ARTICLE_IMAGES.map(({ path, width, height }) => ({
          "@type": "ImageObject",
          url: `${SITE_URL}${path}`,
          width,
          height,
        })),
        datePublished: isoDateTime(article.publishedAt),
        dateModified: isoDateTime(article.updatedAt),
        author: OFFICE,
        publisher: OFFICE,
        isPartOf: { "@id": BLOG_ID },
        inLanguage: "pt-BR",
        articleSection: article.category,
        keywords: article.keywords.join(", "),
        wordCount: articleWordCount(article),
        citation: article.sources.map(({ url: sourceUrl }) => sourceUrl),
      },
      breadcrumb([HOME_CRUMB, BLOG_CRUMB, { name: article.title, url }]),
      // O Google não mostra mais o resultado rico de FAQ (desde 7/5/2026); a
      // marcação fica porque descreve a página para outros buscadores e agentes.
      {
        "@type": "FAQPage",
        "@id": `${url}#perguntas-frequentes`,
        mainEntity: article.questions.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };
}

export function getBlogStructuredData(description: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": BLOG_ID,
        url: BLOG_URL,
        name: `Blog | ${SITE_NAME}`,
        description,
        inLanguage: "pt-BR",
        publisher: OFFICE,
        blogPost: BLOG_ARTICLES.map((article) => ({
          "@type": "BlogPosting",
          "@id": `${articleUrl(article.slug)}#artigo`,
          url: articleUrl(article.slug),
          headline: article.title,
          datePublished: isoDateTime(article.publishedAt),
          dateModified: isoDateTime(article.updatedAt),
        })),
      },
      breadcrumb([HOME_CRUMB, BLOG_CRUMB]),
    ],
  };
}

/** JSON-LD dentro de `<script>`: com `<` escapado, nenhum texto fecha a tag antes da hora. */
export const toJsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c");
