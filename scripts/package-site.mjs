import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const outputDirectory = join(projectRoot, "out");
const archivePath = join(outputDirectory, "tania-melo-site.zip");
const stagingDirectory = mkdtempSync(join(tmpdir(), "tania-melo-site-"));

const files = [
  ["site.html", "index.html"],
  ["sobre.html", "sobre.html"],
  ["contato.html", "contato.html"],
  ["privacidade.html", "privacidade.html"],
  ["termos.html", "termos.html"],
  ["robots.txt", "robots.txt"],
  ["sitemap.xml", "sitemap.xml"],
  ["llms.txt", "llms.txt"],
  ["index.md", "index.md"],
  ["informacoes-publicas.json", "informacoes-publicas.json"],
  ["favicon.ico", "favicon.ico"],
  ["icon.svg", "icon.svg"],
  ["apple-icon.png", "apple-icon.png"],
  ["blog.html", "blog.html"],
  ["blog/feed.xml", "blog/feed.xml"],
];

try {
  mkdirSync(join(stagingDirectory, "blog"));
  // Os guias: só o HTML. Os `.txt` de navegação do Next ficam de fora — o blog
  // usa links comuns, e cada página é pedida inteira ao servidor.
  const articles = readdirSync(join(outputDirectory, "blog")).filter((name) =>
    name.endsWith(".html"),
  );
  if (articles.length === 0) throw new Error("Nenhum guia do blog no build.");
  for (const name of articles) files.push([`blog/${name}`, `blog/${name}`]);

  for (const [source, destination] of files) {
    const sourcePath = join(outputDirectory, source);
    if (!existsSync(sourcePath)) {
      throw new Error(`Arquivo necessário não encontrado no build: ${sourcePath}`);
    }
    copyFileSync(sourcePath, join(stagingDirectory, destination));
  }

  for (const directory of ["fonts", "photos", "svg"]) {
    cpSync(
      join(outputDirectory, directory),
      join(stagingDirectory, directory),
      { recursive: true },
    );
  }

  cpSync(
    join(outputDirectory, "_next", "static"),
    join(stagingDirectory, "_next", "static"),
    { recursive: true },
  );
  copyFileSync(
    join(projectRoot, "public", ".htaccess"),
    join(stagingDirectory, ".htaccess"),
  );
  // O servidor MCP e o server card só existem na hospedagem com PHP.
  cpSync(join(projectRoot, "hosting"), stagingDirectory, { recursive: true });

  if (existsSync(archivePath)) rmSync(archivePath);
  execFileSync("zip", ["-q", "-r", archivePath, "."], {
    cwd: stagingDirectory,
  });
  process.stdout.write(`Pacote pronto: ${resolve(archivePath)}\n`);
} finally {
  rmSync(stagingDirectory, { recursive: true, force: true });
}
