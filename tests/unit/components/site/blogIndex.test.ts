import { describe, expect, it } from "vitest";
import type { BlogArticle } from "@/components/site/blogArticles";
import { articleBadge, byRecency, mostRead } from "@/components/site/blogIndex";

const guide = (slug: string, publishedAt: string, updatedAt = publishedAt) =>
  ({ slug, publishedAt, updatedAt }) as BlogArticle;

describe("articleBadge", () => {
  const today = "2026-12-31";

  it("marca como novo o guia publicado há até 30 dias", () => {
    expect(articleBadge(guide("a", "2026-12-01"), today)).toBe("Novo");
    expect(articleBadge(guide("a", "2026-11-30"), today)).toBeUndefined();
  });

  it("marca como atualizado o guia antigo salvo há até 30 dias", () => {
    expect(articleBadge(guide("a", "2026-06-01", "2026-12-20"), today)).toBe("Atualizado");
    expect(articleBadge(guide("a", "2026-06-01", "2026-11-01"), today)).toBeUndefined();
  });

  it("dá prioridade a novo quando o guia novo também foi editado", () => {
    expect(articleBadge(guide("a", "2026-12-10", "2026-12-20"), today)).toBe("Novo");
  });
});

describe("byRecency", () => {
  it("põe primeiro o atualizado por último e, no empate, o publicado por último", () => {
    const articles = [
      guide("antigo", "2026-01-01"),
      guide("editado", "2026-02-01", "2026-12-05"),
      guide("novo", "2026-12-05"),
    ];

    expect(byRecency(articles).map(({ slug }) => slug)).toEqual(["novo", "editado", "antigo"]);
  });

  it("não mexe na lista recebida", () => {
    const articles = [guide("a", "2026-01-01"), guide("b", "2026-02-01")];

    byRecency(articles);

    expect(articles.map(({ slug }) => slug)).toEqual(["a", "b"]);
  });
});

describe("mostRead", () => {
  it("ordena pelas leituras e deixa de fora o guia sem leitura", () => {
    const articles = [guide("a", "2026-01-01"), guide("b", "2026-01-01"), guide("c", "2026-01-01")];

    expect(mostRead(articles, { a: 3, b: 0, c: 9 }, 5).map(({ slug }) => slug)).toEqual(["c", "a"]);
  });

  it("para no limite pedido", () => {
    const articles = [guide("a", "2026-01-01"), guide("b", "2026-01-01")];

    expect(mostRead(articles, { a: 1, b: 2 }, 1).map(({ slug }) => slug)).toEqual(["b"]);
  });
});
