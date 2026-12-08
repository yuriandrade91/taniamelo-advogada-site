import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BLOG_ARTICLES } from "@/components/site/blogArticles";

describe("public/.htaccess", () => {
  // O LiteSpeed da Hostinger manda o `\"` com a barra: o cabeçalho saía `rel=\"describedby\"`.
  it("escreve o cabeçalho Link sem aspas escapadas", () => {
    const link = readFileSync("public/.htaccess", "utf8")
      .split("\n")
      .find((line) => line.trim().startsWith("Header always set Link"));

    expect(link).toContain('rel="describedby"');
    expect(link).toContain('rel="api-catalog"');
    expect(link).not.toContain('\\"');
  });

  // Com REQUEST_FILENAME, /sobre/__next._tree.txt virava /sobre → sobre.html em ciclo: 500 no servidor.
  it("reescreve para .html testando o caminho pedido inteiro", () => {
    const htaccess = readFileSync("public/.htaccess", "utf8");

    expect(htaccess).toContain("RewriteCond %{DOCUMENT_ROOT}/$1.html -f\n  RewriteRule ^(.+)$ $1.html [L]");
    expect(htaccess).not.toContain("%{REQUEST_FILENAME}.html");
  });
});

/** Os arquivos de descoberta da hospedagem: JSON válido e apontando para o que existe. */
describe("hosting/.well-known", () => {
  const SITE = "https://taniameloadvogada.com.br";
  const wellKnown = (path: string) => readFileSync(`hosting/.well-known/${path}`);
  const json = (path: string) => JSON.parse(wellKnown(path).toString("utf8"));
  const localPath = (url: string) => {
    expect(url.startsWith(`${SITE}/.well-known/`), url).toBe(true);
    return url.slice(`${SITE}/.well-known/`.length);
  };

  it("indexa a skill com o hash SHA-256 do próprio arquivo", () => {
    const { skills } = json("agent-skills/index.json");

    for (const skill of skills) {
      const file = wellKnown(localPath(skill.url));
      expect(skill.digest).toBe(`sha256:${createHash("sha256").update(file).digest("hex")}`);
      expect(file.toString("utf8")).toContain(`name: ${skill.name}\n`);
    }
  });

  it("cataloga o servidor MCP com descrição e documentação que existem", () => {
    const [api] = json("api-catalog").linkset;

    expect(api.anchor).toBe(`${SITE}/mcp.php`);
    for (const { href } of [...api["service-desc"], ...api["service-doc"]]) {
      if (href.includes("/.well-known/")) wellKnown(localPath(href));
    }
  });

  it("monta o catálogo ARD com url ou data, nunca os dois", () => {
    const catalog = json("ai-catalog.json");

    expect(catalog.host.displayName).toBeTruthy();
    for (const entry of catalog.entries) {
      expect(entry.identifier).toMatch(/^urn:air:taniameloadvogada\.com\.br:/);
      expect(Number("url" in entry) + Number("data" in entry)).toBe(1);
      wellKnown(localPath(entry.url));
    }
  });
});

/** Os arquivos para agentes são escritos à mão: este teste não deixa um guia novo ficar de fora. */
describe.each(["public/llms.txt", "public/index.md"])("%s", (path) => {
  const text = readFileSync(path, "utf8");

  it("aponta o blog e cada guia", () => {
    expect(text).toContain("https://taniameloadvogada.com.br/blog");
    for (const { slug } of BLOG_ARTICLES) {
      expect(text, slug).toContain(`https://taniameloadvogada.com.br/blog/${slug}`);
    }
  });
});
