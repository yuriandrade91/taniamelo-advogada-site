import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArticleListen, pickVoice } from "@/components/site/ArticleListen";

/** Uma fala de mentira: guarda o texto e deixa o teste dizer quando ela começou e acabou. */
class FakeUtterance {
  lang = "";
  voice: unknown = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  constructor(readonly text: string) {}
}

const LOCAL_VOICE = { lang: "pt_BR", name: "Luciana", localService: true };
const REMOTE_VOICE = { lang: "pt-BR", name: "Google português do Brasil", localService: false };

const spoken: FakeUtterance[] = [];
let voices: object[] = [];
const synthesis = {
  speaking: false,
  paused: false,
  pending: false,
  speak: vi.fn((utterance: FakeUtterance) => {
    spoken.push(utterance);
    synthesis.speaking = true;
  }),
  cancel: vi.fn(() => {
    synthesis.speaking = false;
  }),
  resume: vi.fn(() => {
    synthesis.paused = false;
  }),
  getVoices: vi.fn(() => voices),
};

const texts = () => spoken.map(({ text }) => text);
const start = (index: number) => act(() => spoken[index]?.onstart?.());
const finishAll = () => act(() => spoken.at(-1)?.onend?.());
const readingNow = () => document.querySelector("[data-reading]");
const listen = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Ouvir o guia" }));

function renderArticle(
  content: ReactNode = (
    <>
      <h1>Auxílio-acidente</h1>
      <p data-listen-skip>Por Tânia Melo · 7 min de leitura</p>
      <nav>
        <ol>
          <li>Sumário</li>
        </ol>
      </nav>
      <p>Quem tem direito. Quanto se recebe.</p>
      <ul>
        <li>Laudo médico</li>
      </ul>
    </>
  ),
) {
  return render(
    <>
      <div id="texto">{content}</div>
      <ArticleListen targetId="texto" />
    </>,
  );
}

beforeEach(() => {
  spoken.length = 0;
  synthesis.speaking = false;
  synthesis.paused = false;
  voices = [{ lang: "en-US", name: "Samantha" }, LOCAL_VOICE];
  vi.stubGlobal("speechSynthesis", synthesis);
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("pickVoice", () => {
  const voice = (name: string, lang = "pt-BR") => ({ name, lang }) as SpeechSynthesisVoice;

  it("prefere a voz neural feminina do Brasil à primeira da lista", () => {
    const voices = [
      voice("Microsoft Daniel - Portuguese (Brazil)"),
      voice("Microsoft Maria - Portuguese (Brazil)"),
      voice("Microsoft Francisca Online (Natural) - Portuguese (Brazil)"),
      voice("Microsoft Antonio Online (Natural) - Portuguese (Brazil)"),
      voice("Joana", "pt-PT"),
    ];

    expect(pickVoice(voices)?.name).toContain("Francisca");
  });

  it("no iPhone fica com a Luciana, e só cai para Portugal sem voz do Brasil", () => {
    expect(pickVoice([voice("Felipe"), voice("Luciana"), voice("Samantha", "en-US")])?.name).toBe("Luciana");
    expect(pickVoice([voice("Joana", "pt-PT"), voice("Samantha", "en-US")])?.name).toBe("Joana");
    expect(pickVoice([voice("Samantha", "en-US")])).toBeUndefined();
  });
});

describe("ArticleListen", () => {
  it("enfileira o guia de uma vez, um parágrafo por fala, em português e sem o que fica de fora", async () => {
    const user = userEvent.setup();
    renderArticle();

    await listen(user);

    expect(texts()).toEqual(["Auxílio-acidente", "Quem tem direito. Quanto se recebe.", "Laudo médico"]);
    expect(spoken.at(-1)).toMatchObject({ lang: "pt-BR", voice: { name: "Luciana" } });
  });

  it("com voz de rede, corta o parágrafo longo em fim de frase, nunca depois de abreviação", async () => {
    voices = [REMOTE_VOICE];
    const paragraph =
      `Antes de pedir, confira cada vínculo e cada salário do extrato ${"com calma ".repeat(12)}junto com a Dra. ` +
      "Tânia Melo confere tudo. Depois, faça o pedido pelo Meu INSS e guarde o protocolo.";
    const user = userEvent.setup();
    renderArticle(<p>{paragraph}</p>);

    await listen(user);

    expect(texts().length).toBeGreaterThan(1);
    expect(texts().join(" ")).toBe(paragraph);
    for (const text of texts()) expect(text).not.toMatch(/Dra\.$/);
  });

  it("marca o bloco do trecho que começa e limpa a marca no fim", async () => {
    const user = userEvent.setup();
    renderArticle();

    await listen(user);
    start(1);
    expect(readingNow()).toHaveTextContent("Quem tem direito.");

    finishAll();
    expect(readingNow()).toBeNull();
    expect(screen.getByRole("button", { name: "Ouvir o guia" })).toBeInTheDocument();
  });

  it("pausa guardando a posição e continua do mesmo trecho", async () => {
    const user = userEvent.setup();
    renderArticle();

    await listen(user);
    start(1);
    await user.click(screen.getByRole("button", { name: "Pausar a leitura" }));
    start(2);

    expect(synthesis.cancel).toHaveBeenCalled();
    expect(readingNow()).toHaveTextContent("Quem tem direito.");

    await user.click(screen.getByRole("button", { name: "Continuar a leitura" }));
    expect(texts().slice(3)).toEqual(["Quem tem direito. Quanto se recebe.", "Laudo médico"]);
  });

  it("para, volta ao começo e esconde o botão de parar", async () => {
    const user = userEvent.setup();
    renderArticle();

    await listen(user);
    start(1);
    await user.click(screen.getByRole("button", { name: "Parar a leitura" }));

    expect(readingNow()).toBeNull();
    expect(screen.queryByRole("button", { name: "Parar a leitura" })).not.toBeInTheDocument();

    await listen(user);
    expect(texts()[3]).toBe("Auxílio-acidente");
  });

  // Safari e Chrome só carregam as vozes na primeira consulta, e ela volta vazia: no clique, a voz escolhida ainda não existia.
  it("pede as vozes ao montar, antes do clique", () => {
    renderArticle();

    expect(synthesis.getVoices).toHaveBeenCalled();
  });

  // No Safari (WebKit até 2026), cancel() seguido de vários speak() só toca o último; no Chrome e no Firefox, o primeiro se perde.
  it("não cancela antes de falar quando nada está tocando", async () => {
    const user = userEvent.setup();
    renderArticle();

    await listen(user);

    expect(synthesis.cancel).not.toHaveBeenCalled();
    expect(texts()).toHaveLength(3);
  });

  it("retoma o sintetizador que o sistema deixou pausado, senão a fila nunca começa", async () => {
    synthesis.paused = true;
    const user = userEvent.setup();
    renderArticle();

    await listen(user);

    expect(synthesis.resume.mock.invocationCallOrder[0]).toBeLessThan(synthesis.speak.mock.invocationCallOrder[0]);
  });

  it("no iPhone, pede o áudio de reprodução, que toca mesmo no modo silencioso", async () => {
    const audioSession = { type: "auto" };
    Object.defineProperty(navigator, "audioSession", { value: audioSession, configurable: true });
    const user = userEvent.setup();
    renderArticle();

    await listen(user);

    expect(audioSession.type).toBe("playback");
    Reflect.deleteProperty(navigator, "audioSession");
  });

  it("avisa quando o navegador não tem voz", async () => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(globalThis, "speechSynthesis");
    const user = userEvent.setup();
    renderArticle();

    await listen(user);

    expect(screen.getByRole("status")).toHaveTextContent("Este navegador não lê textos em voz alta.");
  });
});
