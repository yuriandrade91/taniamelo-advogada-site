import { describe, expect, it } from "vitest";
import { GET } from "@/app/(site)/informacoes-publicas.json/route";

describe("informacoes-publicas.json", () => {
  it("publica os três temas que o servidor MCP responde", async () => {
    const body = await GET().json();

    expect(Object.keys(body)).toEqual(["servicos", "duvidas", "contato"]);
    expect(body.servicos.services.length).toBeGreaterThan(0);
    expect(body.duvidas.questions.length).toBeGreaterThan(0);
    expect(body.contato).toEqual({
      channel: "WhatsApp",
      telephone: "+5521995275421",
      url: "https://wa.me/5521995275421",
    });
  });
});
