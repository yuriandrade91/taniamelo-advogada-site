import type { MetadataRoute } from "next";
import {
  BLOG_ARTICLES,
  BLOG_UPDATED_AT,
  blogPath,
} from "@/components/site/blogArticles";
import { publicRoutes } from "@/constants/paths/routes";
import { SITE_URL } from "@/constants/site";

export const dynamic = "force-static";

/** As datas do blog vêm dos guias: `lastModified` só muda quando o texto muda, e o Google passa a confiar nele. */
const articleDate = (date: string) => new Date(`${date}T12:00:00Z`);

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return [
    { url: SITE_URL, lastModified, priority: 1 },
    ...["sobre", "contato", "privacidade", "termos"].map((path) => ({
      url: `${SITE_URL}/${path}`,
      lastModified,
      priority: 0.5,
    })),
    {
      url: `${SITE_URL}${publicRoutes.blog}`,
      lastModified: articleDate(BLOG_UPDATED_AT),
      priority: 0.8,
    },
    ...BLOG_ARTICLES.map((article) => ({
      url: `${SITE_URL}${blogPath(article.slug)}`,
      lastModified: articleDate(article.updatedAt),
      priority: 0.7,
    })),
  ];
}
