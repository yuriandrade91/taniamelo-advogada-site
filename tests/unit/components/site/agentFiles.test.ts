import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { syncGuideList } from "@/components/site/agentFiles";
import { BLOG_ARTICLES, type BlogArticle } from "@/components/site/blogArticles";

const SITE = "https://taniameloadvogada.com.br";
const guide = (slug: string, title: string) => ({ slug, title }) as BlogArticle;

const LLMS = [
  "## Blog",
  "",
  `- [Todos os guias](${SITE}/blog)`,
  `- [Aposentadoria por idade](${SITE}/blog/aposentadoria-por-idade)`,
  `- [Guia que saiu](${SITE}/blog/guia-que-saiu)`,
  `- [RSS do blog](${SITE}/blog/feed.xml)`,
].join("\n");

const INDEX = [
  "## Guias do blog",
  "",
  `Guias: ${SITE}/blog`,
  "",
  `- Aposentadoria por idade: ${SITE}/blog/aposentadoria-por-idade`,
  `- Guia que saiu: ${SITE}/blog/guia-que-saiu`,
  "",
  "## Contato",
].join("\n");

const ARTICLES = [
  guide("aposentadoria-por-idade", "Título comprido do H1"),
  guide("guia-novo", "Guia novo: com o título do WordPress"),
];

describe("syncGuideList", () => {
  it("deixa como estão os arquivos que já refletem os guias", () => {
    for (const [file, format] of [
      ["public/llms.txt", "link"],
      ["public/index.md", "label"],
    ] as const) {
      const text = readFileSync(file, "utf8");

      expect(syncGuideList(text, BLOG_ARTICLES, format), file).toBe(text);
    }
  });

  it("acrescenta o guia novo com o título dele, tira o que saiu e mantém o rótulo que já existia (llms.txt)", () => {
    expect(syncGuideList(LLMS, ARTICLES, "link")).toBe(
      [
        "## Blog",
        "",
        `- [Todos os guias](${SITE}/blog)`,
        `- [Aposentadoria por idade](${SITE}/blog/aposentadoria-por-idade)`,
        `- [Guia novo: com o título do WordPress](${SITE}/blog/guia-novo)`,
        `- [RSS do blog](${SITE}/blog/feed.xml)`,
      ].join("\n"),
    );
  });

  it("faz o mesmo no formato do index.md, sem mexer no resto do texto", () => {
    expect(syncGuideList(INDEX, ARTICLES, "label")).toBe(
      [
        "## Guias do blog",
        "",
        `Guias: ${SITE}/blog`,
        "",
        `- Aposentadoria por idade: ${SITE}/blog/aposentadoria-por-idade`,
        `- Guia novo: com o título do WordPress: ${SITE}/blog/guia-novo`,
        "",
        "## Contato",
      ].join("\n"),
    );
  });

  it("recusa o arquivo em que não acha a lista, em vez de acrescentar no lugar errado", () => {
    expect(() => syncGuideList("# Sem guias\n", ARTICLES, "link")).toThrow("não achei a lista de guias");
  });
});
