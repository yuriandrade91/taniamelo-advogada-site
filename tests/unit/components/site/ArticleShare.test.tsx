import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ArticleShare } from "@/components/site/ArticleShare";

const page = {
  url: "https://taniameloadvogada.com.br/blog/auxilio-acidente",
  title: "Auxílio-acidente",
  summary: "Quem tem direito.",
};

afterEach(() => {
  Reflect.deleteProperty(navigator, "share");
});

describe("ArticleShare", () => {
  it("abre cada rede em outra aba e o e-mail no próprio programa", () => {
    render(<ArticleShare page={page} />);

    expect(screen.getByRole("link", { name: "Compartilhar por WhatsApp" })).toHaveAttribute(
      "target",
      "_blank",
    );
    expect(screen.getByRole("link", { name: "Compartilhar por E-mail" })).not.toHaveAttribute(
      "target",
    );
  });

  it("copia o endereço do guia e avisa", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    render(<ArticleShare page={page} />);

    await user.click(screen.getByRole("button", { name: "Copiar o link do guia" }));

    expect(writeText).toHaveBeenCalledWith(page.url);
    expect(screen.getByRole("status")).toHaveTextContent("Link copiado.");
  });

  it("só mostra os outros aplicativos onde o navegador compartilha", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ArticleShare page={page} />);
    expect(
      screen.queryByRole("button", { name: "Compartilhar em outros aplicativos" }),
    ).not.toBeInTheDocument();
    unmount();

    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    render(<ArticleShare page={page} />);
    await user.click(screen.getByRole("button", { name: "Compartilhar em outros aplicativos" }));

    expect(share).toHaveBeenCalledWith({ title: page.title, text: page.summary, url: page.url });
  });
});
