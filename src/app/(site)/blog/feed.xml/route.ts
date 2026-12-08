import {
  BLOG_ARTICLES,
  BLOG_FEED_PATH,
  BLOG_UPDATED_AT,
} from "@/components/site/blogArticles";
import { BLOG_URL, articleUrl } from "@/components/site/blogStructuredData";
import { SITE_NAME } from "@/components/site/siteContent";
import { SITE_URL } from "@/constants/site";

export const dynamic = "force-static";

const escapeXml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const rssDate = (date: string) => new Date(`${date}T12:00:00Z`).toUTCString();

/**
 * O RSS do blog. Sai como arquivo no build: leitores de feed, buscadores e
 * agentes acompanham os guias novos sem varrer o site.
 */
export function GET() {
  const items = BLOG_ARTICLES.map((article) => {
    const url = articleUrl(article.slug);
    return [
      "<item>",
      `<title>${escapeXml(article.title)}</title>`,
      `<link>${url}</link>`,
      `<guid isPermaLink="true">${url}</guid>`,
      `<description>${escapeXml(article.summary)}</description>`,
      `<category>${escapeXml(article.category)}</category>`,
      `<pubDate>${rssDate(article.publishedAt)}</pubDate>`,
      "</item>",
    ].join("");
  }).join("");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    `<title>${escapeXml(`Blog | ${SITE_NAME}`)}</title>`,
    `<link>${BLOG_URL}</link>`,
    `<atom:link href="${SITE_URL}${BLOG_FEED_PATH}" rel="self" type="application/rss+xml"/>`,
    "<description>Guias de direito previdenciário e INSS.</description>",
    "<language>pt-BR</language>",
    `<lastBuildDate>${rssDate(BLOG_UPDATED_AT)}</lastBuildDate>`,
    items,
    "</channel></rss>",
  ].join("\n");

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
