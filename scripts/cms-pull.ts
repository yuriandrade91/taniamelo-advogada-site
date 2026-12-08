/**
 * Baixa os guias publicados no WordPress e grava `cmsArticles.json`, de onde
 * o blog os lê (docs/CMS.md, fase 3), as categorias com guia em
 * `cmsCategories.json` e as leituras de cada guia em
 * `cmsViews.json` (a lista "Mais lidos") — à parte, para que ler um guia não
 * mude o arquivo dos guias. Também mantém a lista de guias de `public/llms.txt`
 * e `public/index.md`, que agentes de IA leem. Sem `CMS_API_URL`, não faz nada: os arquivos
 * versionados ficam como estão.
 *
 * Um post fora da convenção interrompe o comando com o post, a seção e o
 * motivo, e o arquivo não muda.
 *
 * Com `--watch` (`pnpm cms:watch`, só para uso local), fica olhando o
 * WordPress e baixa de novo a cada post salvo, publicado ou despublicado, e a
 * cada leitura contada; com
 * o `pnpm dev` aberto, o blog mostra a mudança sozinho. Um erro de convenção
 * aparece aqui e o blog fica com a última versão boa.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { syncGuideList, type GuideListFormat } from "@/components/site/agentFiles";
import {
  toBlogArticle,
  toBlogCategories,
  type WordPressCategory,
  type WordPressPost,
} from "@/components/site/blogCms";

const ARTICLES_FILE = "src/components/site/blog/cmsArticles.json";
const CATEGORIES_FILE = "src/components/site/blog/cmsCategories.json";
const VIEWS_FILE = "src/components/site/blog/cmsViews.json";
const WATCH_INTERVAL_MS = 2000;
/** O máximo que a API do WordPress entrega por vez. */
const PAGE_SIZE = 100;

/** Tudo o que a API lista: ela pagina, e a última página vem em `X-WP-TotalPages`. */
async function fetchAll<T>(apiUrl: string, path: string) {
  const items: T[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const response = await fetch(`${apiUrl}${path}&per_page=${PAGE_SIZE}&page=${page}`);
    if (!response.ok) throw new Error(`CMS respondeu ${response.status}`);
    pages = Number(response.headers.get("X-WP-TotalPages") ?? 1);
    items.push(...((await response.json()) as T[]));
  }
  return items;
}

/** Grava só se mudou: o `pnpm dev` recarrega a página a cada arquivo regravado. */
function writeIfChanged(file: string, content: string) {
  if (readFileSync(file, "utf8") === content) return false;
  writeFileSync(file, content);
  return true;
}

const writeJson = (file: string, value: unknown) =>
  writeIfChanged(file, `${JSON.stringify(value, null, 2)}\n`);

/** Os arquivos para agentes de IA, escritos à mão menos a lista de guias (`agentFiles.ts`). */
const AGENT_FILES: readonly [file: string, format: GuideListFormat][] = [
  ["public/llms.txt", "link"],
  ["public/index.md", "label"],
];

const syncAgentFiles = (articles: Parameters<typeof syncGuideList>[1]) =>
  AGENT_FILES.map(([file, format]) =>
    writeIfChanged(file, syncGuideList(readFileSync(file, "utf8"), articles, format)),
  ).some(Boolean);

async function pull(apiUrl: string) {
  const categories = toBlogCategories(
    await fetchAll<WordPressCategory>(apiUrl, "/categories?hide_empty=true&orderby=id&order=asc"),
  );
  const posts = await fetchAll<WordPressPost & { leituras?: number }>(
    apiUrl,
    "/posts?orderby=date&order=asc&_embed=wp:term",
  );
  const articles = posts.map((post) => toBlogArticle(post, categories));
  const views = Object.fromEntries(posts.map(({ slug, leituras }) => [slug, leituras ?? 0]));
  const changed = [
    writeJson(ARTICLES_FILE, articles) && "guias",
    writeJson(CATEGORIES_FILE, categories) && "categorias",
    writeJson(VIEWS_FILE, views) && "leituras",
    syncAgentFiles(articles) && "llms.txt e index.md",
  ].filter(Boolean);
  process.stdout.write(
    `${articles.length} guia(s) do CMS — ${changed.length ? `atualizado: ${changed.join(" e ")}` : "nada mudou"}\n`,
  );
}

/** Baixa de novo quando muda a lista de posts publicados, o salvamento ou as leituras de algum, ou uma categoria. */
async function watch(apiUrl: string) {
  process.stdout.write(`Olhando ${apiUrl} — Ctrl+C para parar.\n`);
  let seen = "";
  for (;;) {
    try {
      const current = JSON.stringify([
        await fetchAll(apiUrl, "/posts?orderby=date&order=asc&_fields=id,modified,leituras"),
        await fetchAll(apiUrl, "/categories?hide_empty=true&_fields=id,name,description"),
      ]);
      if (current !== seen) {
        seen = current;
        await pull(apiUrl);
      }
    } catch (error) {
      process.stderr.write(`${(error as Error).message}\n`);
    }
    await sleep(WATCH_INTERVAL_MS);
  }
}

const { CMS_API_URL } = process.env;
if (CMS_API_URL) {
  const run = process.argv.includes("--watch") ? watch : pull;
  run(CMS_API_URL).catch((error: Error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
} else {
  process.stdout.write("CMS_API_URL não definida: nada a baixar.\n");
}
