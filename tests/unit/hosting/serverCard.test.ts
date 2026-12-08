import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const card = JSON.parse(
  readFileSync("hosting/.well-known/mcp/server-card.json", "utf8"),
);
const server = readFileSync("hosting/mcp.php", "utf8");

describe("server card do MCP", () => {
  it("anuncia o mesmo nome e a mesma versão que o mcp.php responde", () => {
    expect(server).toContain(`const SERVER_NAME = '${card.name}';`);
    expect(server).toContain(`const SERVER_VERSION = '${card.version}';`);
  });

  it("aponta o endpoint mcp.php com as versões de protocolo que ele aceita", () => {
    const [remote] = card.remotes;
    const versions = remote.supportedProtocolVersions
      .map((version: string) => `'${version}'`)
      .join(", ");

    expect(remote).toMatchObject({
      type: "streamable-http",
      url: "https://taniameloadvogada.com.br/mcp.php",
    });
    expect(server).toContain(`const PROTOCOL_VERSIONS = [${versions}];`);
  });

  it("respeita os limites do formato", () => {
    expect(card.name).toMatch(/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
    expect(card.description.length).toBeLessThanOrEqual(100);
    expect(card.title.length).toBeLessThanOrEqual(100);
  });
});
