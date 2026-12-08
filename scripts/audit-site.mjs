/**
 * Auditoria de SEO do pacote da Hostinger: lê o ZIP que vai ao ar e confere
 * cada página com as regras que o Google documenta e que o blog promete.
 *
 *   pnpm audit:site                      # out/tania-melo-site.zip
 *   node scripts/audit-site.mjs outro.zip
 *
 * Erro (o processo sai com 1): o que quebra indexação ou dado estruturado —
 * canonical errado, link interno quebrado, JSON-LD inválido, H1 ausente ou
 * repetido, imagem sem alt, página fora do sitemap. No blog também viram erro
 * o tamanho do título e da descrição e o mínimo de palavras. Nas páginas
 * institucionais, esses dois só avisam.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

const SITE = "https://taniameloadvogada.com.br";
const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const archive = resolve(process.argv[2] ?? join(projectRoot, "out", "tania-melo-site.zip"));
const root = mkdtempSync(join(tmpdir(), "tania-melo-audit-"));

const errors = [];
const warnings = [];
const rows = [];

const write = (line = "") => process.stdout.write(`${line}\n`);
const fail = (page, message) => errors.push(`${page}: ${message}`);
const warn = (page, message) => warnings.push(`${page}: ${message}`);

/** Todos os arquivos do pacote, com caminho relativo e barra normal. */
function listFiles(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory()
      ? listFiles(path)
      : [relative(root, path).split("\\").join("/")];
  });
}

/** O endereço público de uma página: index.html → /, blog/x.html → /blog/x. */
const urlPathOf = (file) =>
  file === "index.html" ? "/" : `/${file.replace(/\.html$/, "")}`;

/** O arquivo que a hospedagem entrega para um caminho, com as regras do .htaccess. */
function fileFor(path, files) {
  const clean = decodeURIComponent(path.replace(/\/$/, "")) || "/";
  if (clean === "/") return "index.html";
  const direct = clean.slice(1);
  if (files.has(`${direct}.html`)) return `${direct}.html`;
  if (files.has(direct)) return direct;
  return undefined;
}

const wordCount = (text) => text.match(/\S+/g)?.length ?? 0;

function auditPage(file, files, pages) {
  const path = urlPathOf(file);
  const isBlog = path.startsWith("/blog");
  const isArticle = path.startsWith("/blog/");
  const strict = (message) => (isBlog ? fail(path, message) : warn(path, message));
  const { document } = new JSDOM(readFileSync(join(root, file), "utf8")).window;
  const meta = (selector) => document.querySelector(selector)?.getAttribute("content") ?? "";

  if (document.documentElement.lang !== "pt-BR") fail(path, "html sem lang=pt-BR");
  if (/noindex/i.test(meta('meta[name="robots"]'))) fail(path, "meta robots com noindex");

  const title = document.title.trim();
  if (title.length < 30 || title.length > 60) strict(`<title> com ${title.length} caracteres (30 a 60)`);

  const description = meta('meta[name="description"]');
  if (description.length < 120 || description.length > 160) {
    strict(`description com ${description.length} caracteres (120 a 160)`);
  }

  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "";
  const expected = path === "/" ? [SITE, `${SITE}/`] : [`${SITE}${path}`];
  if (!expected.includes(canonical)) fail(path, `canonical "${canonical}" (esperado ${expected[0]})`);

  const h1s = document.querySelectorAll("h1").length;
  if (h1s !== 1) fail(path, `${h1s} elementos h1 (esperado 1)`);

  let previousLevel = 0;
  for (const heading of document.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
    const level = Number(heading.tagName[1]);
    if (previousLevel && level > previousLevel + 1) {
      strict(`título pula de h${previousLevel} para h${level}: "${heading.textContent?.trim()}"`);
    }
    previousLevel = level;
  }

  for (const image of document.querySelectorAll("img")) {
    if (!image.hasAttribute("alt")) fail(path, `imagem sem alt: ${image.getAttribute("src")}`);
  }

  if (isBlog) {
    for (const property of ["og:title", "og:description", "og:url", "og:image"]) {
      if (!meta(`meta[property="${property}"]`)) fail(path, `sem ${property}`);
    }
    if (!meta('meta[property="og:image"]').startsWith("https://")) fail(path, "og:image não é absoluta");
  }

  const types = [];
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent ?? "");
      for (const node of data["@graph"] ?? [data]) types.push(node);
    } catch {
      fail(path, "JSON-LD inválido");
    }
  }
  const nodeTypes = types.flatMap((node) => [node["@type"]].flat());
  if (isArticle) {
    const post = types.find((node) => node["@type"] === "BlogPosting");
    for (const field of ["headline", "image", "datePublished", "dateModified", "author", "publisher"]) {
      if (!post?.[field]) fail(path, `BlogPosting sem ${field}`);
    }
    if (post && post.headline.length > 110) fail(path, "headline com mais de 110 caracteres");
    for (const type of ["BreadcrumbList", "FAQPage"]) {
      if (!nodeTypes.includes(type)) fail(path, `sem ${type}`);
    }
  }

  // Links e recursos internos: todos precisam existir no pacote.
  const references = [
    ...[...document.querySelectorAll("a[href]")].map((element) => element.getAttribute("href")),
    ...[...document.querySelectorAll("img[src], script[src]")].map((element) => element.getAttribute("src")),
    ...[...document.querySelectorAll('link[rel="stylesheet"][href], link[rel="alternate"][href]')].map(
      (element) => element.getAttribute("href"),
    ),
  ];
  let internalLinks = 0;
  for (const reference of references) {
    if (!reference) continue;
    const local = reference.startsWith(SITE) ? reference.slice(SITE.length) || "/" : reference;
    if (local.startsWith("#")) {
      if (local.length > 1 && !document.getElementById(local.slice(1))) {
        fail(path, `âncora sem destino: ${local}`);
      }
      continue;
    }
    if (!local.startsWith("/")) continue;
    const [target, hash] = local.split("#");
    const targetFile = fileFor(target.split("?")[0], files);
    if (!targetFile) {
      fail(path, `link ou recurso quebrado: ${reference}`);
      continue;
    }
    if (targetFile.endsWith(".html")) internalLinks += 1;
    if (hash && targetFile.endsWith(".html") && !pages.get(targetFile)?.includes(`id="${hash}"`)) {
      fail(path, `âncora inexistente em ${target}: #${hash}`);
    }
  }

  const words = wordCount(document.querySelector("main")?.textContent ?? "");
  if (isArticle && words < 900) fail(path, `${words} palavras no conteúdo (mínimo 900)`);

  rows.push({ path, title: title.length, description: description.length, words, links: internalLinks, schema: [...new Set(nodeTypes)].join(", ") });
}

try {
  if (!existsSync(archive)) throw new Error(`Pacote não encontrado: ${archive}`);
  execFileSync("unzip", ["-q", archive, "-d", root]);

  const fileList = listFiles(root);
  const files = new Set(fileList);
  const htmlFiles = fileList.filter((file) => file.endsWith(".html")).sort();
  const pages = new Map(htmlFiles.map((file) => [file, readFileSync(join(root, file), "utf8")]));

  for (const file of htmlFiles) auditPage(file, files, pages);

  // O site como um todo.
  if (!files.has(".htaccess")) fail("pacote", "sem .htaccess");
  if (!files.has(".well-known/mcp/server-card.json")) fail("pacote", "sem server card do MCP");

  const sitemapUrls = [...readFileSync(join(root, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, url]) => url,
  );
  for (const url of sitemapUrls) {
    if (!fileFor(url.slice(SITE.length) || "/", files)) fail("sitemap.xml", `endereço sem página: ${url}`);
  }
  for (const file of htmlFiles.filter((name) => name.startsWith("blog"))) {
    if (!sitemapUrls.includes(`${SITE}${urlPathOf(file)}`)) fail("sitemap.xml", `fora do sitemap: ${urlPathOf(file)}`);
  }

  const robots = readFileSync(join(root, "robots.txt"), "utf8");
  if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) fail("robots.txt", "sem a linha Sitemap");
  if (/Disallow:\s*\/(blog)?\s*$/m.test(robots)) fail("robots.txt", "bloqueia o site ou o blog");

  const articleCount = htmlFiles.filter((file) => file.startsWith("blog/")).length;
  const feedItems = readFileSync(join(root, "blog", "feed.xml"), "utf8").match(/<item>/g)?.length ?? 0;
  if (feedItems !== articleCount) fail("blog/feed.xml", `${feedItems} itens para ${articleCount} guias`);

  write(`Pacote: ${archive}`);
  write(`${htmlFiles.length} páginas, ${sitemapUrls.length} endereços no sitemap, ${feedItems} itens no RSS\n`);
  write("página".padEnd(48) + "title  desc  palavras  links  dados estruturados");
  for (const row of rows) {
    write(
      `${row.path.padEnd(48)}${String(row.title).padStart(5)} ${String(row.description).padStart(5)} ${String(row.words).padStart(9)} ${String(row.links).padStart(6)}  ${row.schema}`,
    );
  }
  write();
  for (const message of warnings) write(`aviso  ${message}`);
  for (const message of errors) write(`ERRO   ${message}`);
  write(`\n${errors.length} erro(s), ${warnings.length} aviso(s).`);
  process.exitCode = errors.length ? 1 : 0;
} finally {
  rmSync(root, { recursive: true, force: true });
}
