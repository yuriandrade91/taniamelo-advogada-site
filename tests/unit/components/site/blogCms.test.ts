import { describe, expect, it } from "vitest";
import type { BlogArticle } from "@/components/site/blogArticles";
import { toBlogArticle, toBlogCategories, type WordPressPost } from "@/components/site/blogCms";
import expectedArticle from "../../support/wordpressArticle.json";
import publishedPost from "../../support/wordpressPost.json";

/**
 * `wordpressPost.json` é a resposta real da API (WordPress 7.1, Secure Custom
 * Fields 6.9) para o guia do auxílio-acidente: o HTML com as classes e espaços
 * que o WordPress acrescenta ao publicar. `wordpressArticle.json` é o mesmo
 * guia como estava escrito no código antes da migração.
 */
const post = publishedPost as WordPressPost;
const accidentBenefit = expectedArticle as BlogArticle;

/** As categorias do blog como o `cms:pull` as entrega ao conversor. */
const CATEGORIES = [
  { name: "Aposentadorias", description: "" },
  { name: "Incapacidade e acidente", description: "" },
];

const withContent = (find: string, replace: string): WordPressPost => {
  expect(post.content.rendered).toContain(find);
  return { ...post, content: { rendered: post.content.rendered.replace(find, replace) } };
};

const TABLE_END = "</figure>";
const INTRO_END = "existe o auxílio-acidente.</p>";

describe("toBlogArticle", () => {
  it("lê o post publicado no WordPress como o mesmo guia do código", () => {
    expect(toBlogArticle(post, CATEGORIES)).toEqual(accidentBenefit);
  });

  it("data a atualização pelo último salvamento no WordPress", () => {
    const edited = { ...post, modified: "2026-12-05T14:30:00" };

    expect(toBlogArticle(edited, CATEGORIES)).toMatchObject({ publishedAt: "2026-12-01", updatedAt: "2026-12-05" });
  });

  it("deixa negrito e itálico como texto simples", () => {
    const formatted = withContent(INTRO_END, "existe o <strong>auxílio-<em>acidente</em></strong>.</p>");

    expect(toBlogArticle(formatted, CATEGORIES)).toEqual(accidentBenefit);
  });

  it("barra bloco fora de ordem, dizendo o post, a seção e o motivo", () => {
    const late = withContent(TABLE_END, `${TABLE_END}<p>Mais um parágrafo.</p>`);

    expect(() => toBlogArticle(late, CATEGORIES)).toThrow(
      'Post "auxilio-acidente": Seção "O que acumula com o auxílio-acidente": parágrafo depois da tabela',
    );
  });

  it("barra link no meio do texto", () => {
    const linked = withContent(INTRO_END, 'existe o <a href="/blog/pericia-do-inss">auxílio</a>.</p>');

    expect(() => toBlogArticle(linked, CATEGORIES)).toThrow("Introdução: link no meio do texto");
  });

  it("barra tabela sem legenda", () => {
    const uncaptioned = withContent(
      '<figcaption class="wp-element-caption">Auxílio-acidente e outras rendas</figcaption>',
      "",
    );

    expect(() => toBlogArticle(uncaptioned, CATEGORIES)).toThrow("a tabela precisa de linha de cabeçalho e de legenda");
  });

  it("barra imagem e outros blocos fora do padrão", () => {
    const withImage = withContent(TABLE_END, `${TABLE_END}<figure class="wp-block-image"><img src="x.jpg"></figure>`);

    expect(() => toBlogArticle(withImage, CATEGORIES)).toThrow("bloco fora do padrão (<figure>)");
  });

  it("barra post sem uma categoria do blog", () => {
    const uncategorized = {
      ...post,
      _embedded: { "wp:term": [[{ taxonomy: "category", name: "Uncategorized" }]] },
    };

    expect(() => toBlogArticle(uncategorized, CATEGORIES)).toThrow("(veio: Uncategorized)");
  });
});

describe("toBlogCategories", () => {
  it("leva as categorias do WordPress para o blog, menos a padrão", () => {
    const categories = toBlogCategories([
      { id: 1, name: "Uncategorized", description: "" },
      { id: 2, name: "Aposentadorias", description: " Requisitos e cálculo. " },
      { id: 7, name: "Benefícios &amp; auxílios", description: "" },
    ]);

    expect(categories).toEqual([
      { name: "Aposentadorias", description: "Requisitos e cálculo." },
      { name: "Benefícios & auxílios", description: "" },
    ]);
  });
});
