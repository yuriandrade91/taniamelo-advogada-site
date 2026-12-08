import { describe, expect, it } from "vitest";
import { shareLinks } from "@/components/site/blogShare";

const page = {
  url: "https://taniameloadvogada.com.br/blog/aposentadoria-por-idade",
  title: "Aposentadoria por idade: requisitos & valor",
  summary: "Idade mínima e carência.",
};

const hrefOf = (network: string) =>
  new URL(shareLinks(page).find((link) => link.network === network)?.href ?? "");

describe("shareLinks", () => {
  it("leva o guia a cada rede pelo endereço de compartilhamento dela", () => {
    expect(shareLinks(page).map(({ network }) => network)).toEqual([
      "whatsapp",
      "facebook",
      "linkedin",
      "x",
      "email",
    ]);
    expect(hrefOf("facebook").searchParams.get("u")).toBe(page.url);
    expect(hrefOf("linkedin").searchParams.get("url")).toBe(page.url);
    expect(hrefOf("x").searchParams.get("url")).toBe(page.url);
  });

  it("escreve título e endereço na mensagem, com o & do título escapado", () => {
    expect(hrefOf("whatsapp").searchParams.get("text")).toBe(`${page.title} ${page.url}`);
    expect(hrefOf("x").searchParams.get("text")).toBe(page.title);
  });

  it("monta o e-mail com o título no assunto e o resumo antes do link", () => {
    const email = hrefOf("email");

    expect(email.protocol).toBe("mailto:");
    expect(email.searchParams.get("subject")).toBe(page.title);
    expect(email.searchParams.get("body")).toBe(`${page.summary}\n\n${page.url}`);
  });
});
