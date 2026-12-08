import type { BlogArticle } from "./blogArticles";

/**
 * O que o índice do blog destaca: os selos "Novo" e "Atualizado", a ordem do
 * mais recente ao mais antigo e os mais lidos.
 *
 * O site é estático: "hoje" é o dia do build. Como cada publicação gera o site
 * de novo, o selo acompanha o blog; sem publicação nenhuma por semanas, ele
 * só cai no build seguinte.
 */

/** Quantos dias o guia fica com o selo. */
export const BADGE_DAYS = 30;

export type ArticleBadge = "Novo" | "Atualizado";

const daysBetween = (from: string, to: string) =>
  (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000;

/** "Novo": publicado há até 30 dias. "Atualizado": salvo depois de publicado, há até 30 dias. */
export function articleBadge(article: BlogArticle, today: string): ArticleBadge | undefined {
  if (daysBetween(article.publishedAt, today) <= BADGE_DAYS) return "Novo";
  if (article.updatedAt > article.publishedAt && daysBetween(article.updatedAt, today) <= BADGE_DAYS) {
    return "Atualizado";
  }
  return undefined;
}

/** Do mais recente ao mais antigo: pela atualização e, no empate, pela publicação; empate dos dois mantém a ordem do blog. */
export const byRecency = (articles: readonly BlogArticle[]) =>
  [...articles].sort(
    (a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.publishedAt.localeCompare(a.publishedAt),
  );

/** Os `count` guias mais lidos; guia sem leitura não entra. */
export const mostRead = (
  articles: readonly BlogArticle[],
  views: Readonly<Record<string, number>>,
  count: number,
) =>
  articles
    .filter(({ slug }) => (views[slug] ?? 0) > 0)
    .sort((a, b) => views[b.slug] - views[a.slug])
    .slice(0, count);
