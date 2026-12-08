import type { BlogArticle } from "./blogArticles";
import { articleUrl } from "./blogStructuredData";

/**
 * A lista de guias de `public/llms.txt` e de `public/index.md`, os arquivos
 * que agentes de IA leem.
 *
 * O resto desses arquivos é escrito à mão; a lista de guias não: ela vem do
 * WordPress e o `pnpm cms:pull` a reescreve, para que o guia novo apareça
 * sem ninguém lembrar de editar dois arquivos — e para que o teste
 * `agentFiles.test.ts`, que confere isso, não derrube a publicação.
 *
 * O rótulo que já está no arquivo é mantido; o guia que ainda não está leva o
 * título dele. Rodar de novo sobre o resultado não muda nada.
 */

/** `llms.txt`: `- [rótulo](endereço)`; `index.md`: `- rótulo: endereço`. */
export type GuideListFormat = "link" | "label";

const SLUG = String.raw`[a-z0-9]+(?:-[a-z0-9]+)*`;
const PREFIX = articleUrl("").replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
const GUIDE_LINE: Record<GuideListFormat, RegExp> = {
  link: new RegExp(String.raw`^- \[(.+)\]\(${PREFIX}(${SLUG})\)$`),
  label: new RegExp(String.raw`^- (.+): ${PREFIX}(${SLUG})$`),
};

const RENDER: Record<GuideListFormat, (label: string, url: string) => string> = {
  link: (label, url) => `- [${label}](${url})`,
  label: (label, url) => `- ${label}: ${url}`,
};

/** O texto com a lista de guias trocada pela de `articles`, na ordem dada. */
export function syncGuideList(text: string, articles: readonly BlogArticle[], format: GuideListFormat) {
  const lines = text.split("\n");
  const parse = (line: string | undefined) => (line === undefined ? null : GUIDE_LINE[format].exec(line));

  const first = lines.findIndex((line) => parse(line));
  if (first < 0) throw new Error("não achei a lista de guias (linhas com o endereço de um guia)");
  let last = first;
  while (parse(lines[last + 1])) last++;

  const labels = new Map(
    lines.slice(first, last + 1).map((line) => {
      const [, label, slug] = parse(line)!;
      return [slug, label] as const;
    }),
  );
  lines.splice(
    first,
    last - first + 1,
    ...articles.map(({ slug, title }) => RENDER[format](labels.get(slug) ?? title, articleUrl(slug))),
  );
  return lines.join("\n");
}
