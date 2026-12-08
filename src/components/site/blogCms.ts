import { JSDOM } from "jsdom";
import type { BlogArticle, BlogCategory, BlogSection, BlogTable } from "./blogArticles";

/**
 * O post do WordPress como guia do blog (docs/CMS.md).
 *
 * O WordPress só guarda o texto; quem desenha é o site. O corpo do post
 * carrega a introdução, as seções, "Em resumo" e as perguntas frequentes; os
 * campos do grupo "Guia" (mu-plugin `padrao-do-blog.php`, no repositório do
 * CMS) carregam o que o corpo não tem. A convenção do corpo:
 * - o que vem antes do primeiro título H2 é a introdução;
 * - cada H2 abre uma seção: parágrafos, uma tabela (com cabeçalho e legenda),
 *   uma lista numerada (o passo a passo), uma lista e uma citação (a nota),
 *   nesta ordem e nenhum repetido; o último parágrafo pode ser só o link para
 *   outro guia, o "Guia completo";
 * - o H2 "Em resumo" traz um parágrafo; o H2 "Perguntas frequentes", cada
 *   pergunta como H3 e a resposta num parágrafo.
 *
 * O que foge disso interrompe o `cms:pull` com o post, a seção e o motivo: a
 * publicação não sai, e o site no ar continua o mesmo.
 */

export const CONCLUSION_HEADING = "Em resumo";
export const QUESTIONS_HEADING = "Perguntas frequentes";

/** O que o `cms:pull` lê de cada post da API REST (`/wp/v2/posts?_embed=wp:term`). */
export type WordPressPost = {
  slug: string;
  /** Data e hora locais da publicação: `2026-12-01T09:00:00`. */
  date: string;
  /** Data e hora locais do último salvamento. */
  modified: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content: { rendered: string };
  /** Campo vazio vem `null`; repetível vazio, `false`. */
  acf: {
    titulo_seo: string | null;
    palavras_chave: string | null;
    resposta_rapida: string | null;
    fontes: readonly { rotulo: string; url: string }[] | false | null;
    relacionados: string | null;
  };
  _embedded?: { "wp:term"?: readonly (readonly { taxonomy: string; name: string }[])[] };
};

/** O que pode vir numa seção, na ordem em que precisa vir. */
const SECTION_SLOTS = ["paragraph", "table", "steps", "bullets", "note", "see"] as const;
type SectionSlot = (typeof SECTION_SLOTS)[number];

/** Os nomes que o editor do WordPress mostra: é quem escreve que lê o erro. */
const SLOT_NAMES: Record<SectionSlot, { name: string; after: string }> = {
  paragraph: { name: "parágrafo", after: "do parágrafo" },
  table: { name: "tabela", after: "da tabela" },
  steps: { name: "lista numerada", after: "da lista numerada" },
  bullets: { name: "lista", after: "da lista" },
  note: { name: "citação", after: "da citação" },
  see: { name: "link do guia completo", after: "do link do guia completo" },
};

/** Texto puro: negrito e itálico viram texto, entidades se desfazem, espaços se juntam. */
function plainText(node: Element | DocumentFragment, where: string) {
  if (node.querySelector("a")) {
    throw new Error(
      `${where}: link no meio do texto — guia vai no link do guia completo; fonte, nas fontes`,
    );
  }
  return (node.textContent ?? "").replace(/\s+/g, " ").trim();
}

const htmlText = (html: string, where: string) => plainText(JSDOM.fragment(html), where);

const lines = (text: string | null) =>
  (text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

/** O endereço do guia, se o parágrafo é só um link para `/blog/<endereço>`. */
function guideLinkOf(paragraph: Element) {
  const link = paragraph.querySelector("a");
  if (!link || link.textContent?.trim() !== paragraph.textContent?.trim()) return undefined;
  const { pathname } = new URL(link.getAttribute("href") ?? "", "https://localhost");
  return pathname.match(/^\/blog\/([a-z0-9-]+)\/?$/)?.[1];
}

function slotOf(block: Element, where: string): SectionSlot {
  switch (block.tagName) {
    case "P":
      return guideLinkOf(block) ? "see" : "paragraph";
    case "FIGURE":
      if (block.querySelector("table")) return "table";
      break;
    case "OL":
      return "steps";
    case "UL":
      return "bullets";
    case "BLOCKQUOTE":
      return "note";
  }
  throw new Error(`${where}: bloco fora do padrão (<${block.tagName.toLowerCase()}>)`);
}

function toTable(figure: Element, where: string): BlogTable {
  const caption = figure.querySelector("figcaption");
  const head = [...figure.querySelectorAll("thead th")];
  if (!caption || head.length === 0) {
    throw new Error(`${where}: a tabela precisa de linha de cabeçalho e de legenda`);
  }
  return {
    caption: plainText(caption, where),
    head: head.map((cell) => plainText(cell, where)),
    rows: [...figure.querySelectorAll("tbody tr")].map((row) =>
      [...row.querySelectorAll("td, th")].map((cell) => plainText(cell, where)),
    ),
  };
}

function toItems(list: Element, where: string) {
  if (list.querySelector("ul, ol")) throw new Error(`${where}: lista dentro de lista`);
  return [...list.children].map((item) => plainText(item, where));
}

function toSection(heading: string, blocks: readonly Element[]): BlogSection {
  const where = `Seção "${heading}"`;
  const paragraphs: string[] = [];
  let table: BlogTable | undefined;
  let steps: string[] | undefined;
  let bullets: string[] | undefined;
  let note: string | undefined;
  let see: string | undefined;
  let previous: SectionSlot | undefined;

  for (const block of blocks) {
    const slot = slotOf(block, where);
    if (previous) {
      const order = SECTION_SLOTS.indexOf(slot) - SECTION_SLOTS.indexOf(previous);
      if (order < 0 || (order === 0 && slot !== "paragraph")) {
        throw new Error(`${where}: ${SLOT_NAMES[slot].name} depois ${SLOT_NAMES[previous].after}`);
      }
    }
    previous = slot;

    if (slot === "paragraph") paragraphs.push(plainText(block, where));
    else if (slot === "table") table = toTable(block, where);
    else if (slot === "steps") steps = toItems(block, where);
    else if (slot === "bullets") bullets = toItems(block, where);
    else if (slot === "note")
      note = [...block.querySelectorAll("p")].map((p) => plainText(p, where)).join(" ");
    else see = guideLinkOf(block);
  }

  return {
    heading,
    paragraphs,
    ...(table && { table }),
    ...(steps && { steps }),
    ...(bullets && { bullets }),
    ...(note && { note }),
    ...(see && { see }),
  };
}

function toQuestions(blocks: readonly Element[]) {
  const where = `"${QUESTIONS_HEADING}"`;
  const paired = blocks.every((block, index) => block.tagName === (index % 2 ? "P" : "H3"));
  if (!paired || blocks.length % 2) {
    throw new Error(`${where}: cada pergunta é um título H3, com a resposta num parágrafo logo abaixo`);
  }
  const questions = [];
  for (let index = 0; index < blocks.length; index += 2) {
    questions.push({
      question: plainText(blocks[index], where),
      answer: plainText(blocks[index + 1], where),
    });
  }
  return questions;
}

/** O corpo do post, cortado nos títulos H2: introdução, seções, conclusão e perguntas. */
function toBody(html: string) {
  const [introduction, ...groups] = [...JSDOM.fragment(html).children].reduce<
    { heading: string; blocks: Element[] }[]
  >(
    (all, block) => {
      if (block.tagName === "H2") all.push({ heading: plainText(block, "Título H2"), blocks: [] });
      else all[all.length - 1].blocks.push(block);
      return all;
    },
    [{ heading: "Introdução", blocks: [] }],
  );

  const conclusion = groups.find(({ heading }) => heading === CONCLUSION_HEADING);
  if (conclusion?.blocks.length !== 1 || conclusion.blocks[0].tagName !== "P") {
    throw new Error(`falta o título H2 "${CONCLUSION_HEADING}", seguido de um parágrafo só`);
  }

  return {
    introduction: introduction.blocks.map((block) => {
      if (block.tagName !== "P") throw new Error("Introdução: só parágrafos antes do primeiro H2");
      return plainText(block, "Introdução");
    }),
    sections: groups
      .filter(({ heading }) => heading !== CONCLUSION_HEADING && heading !== QUESTIONS_HEADING)
      .map(({ heading, blocks }) => toSection(heading, blocks)),
    conclusion: plainText(conclusion.blocks[0], `"${CONCLUSION_HEADING}"`),
    questions: toQuestions(
      groups.find(({ heading }) => heading === QUESTIONS_HEADING)?.blocks ?? [],
    ),
  };
}

/** O que o `cms:pull` lê de cada categoria (`/wp/v2/categories`). */
export type WordPressCategory = { id: number; name: string; description: string };

/**
 * A categoria padrão do WordPress ("Sem categoria"): é onde cai o post em que
 * ninguém escolheu a categoria, então não vira seção do blog.
 */
const DEFAULT_CATEGORY_ID = 1;

/** As categorias do blog: as do WordPress, sem a padrão. */
export const toBlogCategories = (categories: readonly WordPressCategory[]): BlogCategory[] =>
  categories
    .filter(({ id }) => id !== DEFAULT_CATEGORY_ID)
    .map(({ name, description }) => ({
      name: htmlText(name, "Categoria"),
      description: description.trim(),
    }));

function categoryOf(post: WordPressPost, categories: readonly BlogCategory[]) {
  const names = (post._embedded?.["wp:term"] ?? [])
    .flat()
    .filter(({ taxonomy }) => taxonomy === "category")
    .map(({ name }) => htmlText(name, "Categoria"));
  const category = categories.find(({ name }) => names.length === 1 && names[0] === name);
  if (!category) {
    throw new Error(
      `a categoria precisa ser uma só, entre ${categories.map(({ name }) => name).join(", ")} (veio: ${names.join(", ") || "nenhuma"})`,
    );
  }
  return category.name;
}

/** O post publicado no WordPress, como o blog o desenha, numa das `categories` do blog. */
export function toBlogArticle(post: WordPressPost, categories: readonly BlogCategory[]): BlogArticle {
  try {
    const { acf } = post;
    return {
      slug: post.slug,
      category: categoryOf(post, categories),
      title: htmlText(post.title.rendered, "Título"),
      seoTitle: (acf.titulo_seo ?? "").trim(),
      summary: htmlText(post.excerpt.rendered, "Resumo"),
      keywords: lines(acf.palavras_chave),
      publishedAt: post.date.slice(0, 10),
      // Qualquer salvamento no WordPress conta como atualização.
      updatedAt: post.modified.slice(0, 10),
      answer: (acf.resposta_rapida ?? "").trim(),
      ...toBody(post.content.rendered),
      sources: (acf.fontes || []).map(({ rotulo, url }) => ({ label: rotulo.trim(), url: url.trim() })),
      related: lines(acf.relacionados),
    };
  } catch (error) {
    throw new Error(`Post "${post.slug}": ${(error as Error).message}`);
  }
}
