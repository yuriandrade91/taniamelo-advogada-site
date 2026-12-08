import { afterEach, describe, expect, it, vi } from "vitest";
import { webMcpScript } from "@/components/site/WebMcpTools";

type Topic = "servicos" | "duvidas" | "contato";
type RegisteredTool = {
  name: string;
  inputSchema: { properties: { topic: { enum: Topic[] } } };
  annotations: { readOnlyHint: boolean };
  execute: (input: { topic: string }) => object;
};

/** Roda o script como o navegador rodaria, ao ler o HTML. */
const runScript = () => new Function(webMcpScript())();

const fakeContext = (target: object, extra: object = {}) => {
  const registerTool = vi.fn((tool: RegisteredTool) => {
    void tool;
    return Promise.resolve(undefined);
  });
  Object.defineProperty(target, "modelContext", {
    configurable: true,
    value: { registerTool, ...extra },
  });
  return registerTool;
};

afterEach(() => {
  Reflect.deleteProperty(document, "modelContext");
  Reflect.deleteProperty(navigator, "modelContext");
});

describe("webMcpScript", () => {
  it("registra uma ferramenta somente de leitura com informações públicas", () => {
    const waitForToolsUntil = vi.fn();
    const registerTool = fakeContext(document, { waitForToolsUntil });

    runScript();
    const [tool] = registerTool.mock.calls[0];

    expect(tool.name).toBe("informacoes_publicas");
    expect(tool.inputSchema.properties.topic.enum).toEqual(["servicos", "duvidas", "contato"]);
    expect(tool.annotations.readOnlyHint).toBe(true);
    expect(tool.execute({ topic: "contato" })).toEqual({
      channel: "WhatsApp",
      telephone: "+5521995275421",
      url: "https://wa.me/5521995275421",
    });
    expect(() => tool.execute({ topic: "constructor" })).toThrow("não reconhecido");
    expect(waitForToolsUntil).toHaveBeenCalledWith(expect.any(Promise));
  });

  it("usa o navigator.modelContext da prévia do Chrome quando o document não tem", () => {
    const registerTool = fakeContext(navigator);

    runScript();

    expect(registerTool.mock.calls[0][0].name).toBe("informacoes_publicas");
  });

  it("não fecha a tag script com o conteúdo", () => {
    expect(webMcpScript()).not.toMatch(/<\/script/i);
  });

  it("não faz nada em navegadores sem suporte a WebMCP", () => {
    expect(runScript).not.toThrow();
  });
});
