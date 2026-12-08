"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon, StopIcon } from "./siteIcons";

/** O que se lê: títulos, parágrafos e itens de lista — fora tabela, figura, navegação e o que pedir para ficar de fora. */
const READABLE = "h1, h2, h3, p, li";
const NOT_READ = "nav, table, figure, [data-listen-skip]";

type Chunk = Readonly<{ block: HTMLElement; text: string }>;
type ListenStatus = "idle" | "playing" | "paused" | "unsupported" | "failed";

const STATUS_MESSAGE: Partial<Record<ListenStatus, string>> = {
  unsupported: "Este navegador não lê textos em voz alta.",
  failed: "A leitura parou. Tente de novo.",
};

/**
 * Até quantos caracteres vai cada fala nas vozes de rede (as do Google no
 * Chrome): elas cortam uma fala de mais de ~15 s no meio. As vozes do aparelho
 * (Apple, Microsoft, Android) leem o parágrafo inteiro — a entonação corre como
 * a de quem lê, sem recomeçar a cada ponto.
 */
const REMOTE_VOICE_LIMIT = 220;

/** "art.", "nº.", "inc." fecham abreviação, não frase: o segmentador quebraria ali. */
const ABBREVIATION_END = /\b(?:arts?|incs?|n|nº|p|pág|dr|dra|sr|sra|ex)\.$/i;

function sentencesOf(text: string) {
  if (typeof Intl.Segmenter !== "function") return [text];
  const segmenter = new Intl.Segmenter("pt-BR", { granularity: "sentence" });
  const sentences: string[] = [];
  for (const { segment } of segmenter.segment(text)) {
    const last = sentences.length - 1;
    if (last >= 0 && ABBREVIATION_END.test(sentences[last])) sentences[last] += ` ${segment.trim()}`;
    else sentences.push(segment.trim());
  }
  return sentences.filter(Boolean);
}

/** Junta frases seguidas até `limit` caracteres; o corte cai sempre em fim de frase. */
function groupSentences(text: string, limit: number) {
  if (text.length <= limit) return [text];
  return sentencesOf(text).reduce<string[]>((groups, sentence) => {
    const last = groups.length - 1;
    if (last >= 0 && groups[last].length + sentence.length < limit) groups[last] += ` ${sentence}`;
    else groups.push(sentence);
    return groups;
  }, []);
}

function chunksOf(root: HTMLElement, limit: number): Chunk[] {
  return [...root.querySelectorAll<HTMLElement>(READABLE)]
    .filter((block) => !block.closest(NOT_READ))
    .flatMap((block) => {
      const text = block.textContent?.replace(/\s+/g, " ").trim() ?? "";
      return text ? groupSentences(text, limit).map((part) => ({ block, text: part })) : [];
    });
}

/** Vozes neurais: as "Natural"/"Online" do Edge, as "Premium"/"Enhanced" da Apple e as do Google no Chrome. */
const NATURAL_VOICE = /natural|online|neural|premium|enhanced|aprimorad|google/i;
const FEMALE_VOICE =
  /francisca|thalita|brenda|elza|giovanna|leila|let[ií]cia|manuela|yara|maria|luciana|fernanda|camila|vit[óo]ria|google portugu[êe]s do brasil/i;
const MALE_VOICE = /antonio|ant[ôo]nio|daniel|donato|f[áa]bio|humberto|j[úu]lio|nicolau|val[ée]rio|felipe|thiago|ricardo/i;

/**
 * A voz mais humana que o aparelho tiver: português do Brasil, feminina e
 * neural antes de tudo. Cada sistema traz vozes diferentes (Edge: Francisca e
 * Thalita "Natural"; Chrome: a do Google; iPhone e Mac: Luciana), e a primeira
 * da lista costuma ser a mais robótica — no Windows, o Daniel.
 */
export function pickVoice(voices: readonly SpeechSynthesisVoice[]) {
  const lang = (voice: SpeechSynthesisVoice) => voice.lang.replace("_", "-").toLowerCase();
  const score = (voice: SpeechSynthesisVoice) =>
    (lang(voice) === "pt-br" ? 8 : 0) +
    (NATURAL_VOICE.test(voice.name) ? 4 : 0) +
    (FEMALE_VOICE.test(voice.name) ? 2 : 0) -
    (MALE_VOICE.test(voice.name) ? 6 : 0);

  return voices
    .filter((voice) => lang(voice).startsWith("pt"))
    .reduce<SpeechSynthesisVoice | undefined>(
      (best, voice) => (!best || score(voice) > score(best) ? voice : best),
      undefined,
    );
}

const portugueseVoice = () => pickVoice(speechSynthesis.getVoices());

/**
 * No iPhone, o modo silencioso cala a voz do navegador. O tipo "playback" do
 * Audio Session (Safari 16.4+) diz que o som foi pedido, como o de um vídeo, e
 * ele toca mesmo assim. Onde a API não existe, nada muda.
 */
function playEvenInSilentMode() {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";
}

/**
 * "Ouvir o guia": a voz do próprio aparelho (Web Speech API) lê o texto que
 * está na tela, em ordem, e marca com `data-reading` o bloco da vez — quem
 * acompanha com os olhos sabe onde a leitura está. Sem arquivo de áudio para
 * gerar, hospedar ou manter em dia: o guia mudou, a leitura muda junto.
 *
 * O guia inteiro entra de uma vez na fila do sintetizador: um trecho emenda
 * no outro sem esperar o fim do anterior (antes, cada frase só era pedida no
 * fim da outra, e a leitura saía picotada).
 *
 * Pausar cancela a fala e guarda a posição; continuar recomeça o trecho da
 * vez. O `pause()` nativo não serve: no Chrome do Android ele encerra a fala.
 */
export function ArticleListen({ targetId }: Readonly<{ targetId: string }>) {
  const [status, setStatus] = useState<ListenStatus>("idle");
  const queue = useRef<Chunk[]>([]);
  const position = useRef(0);
  // Cada início ganha um número; o fim de uma fala cancelada não avança a fila nova.
  const run = useRef(0);
  const marked = useRef<HTMLElement | null>(null);
  // O Chrome deixa de chamar o `onend` de uma fala que o coletor de lixo levou: a fila fica guardada aqui.
  const utterances = useRef<SpeechSynthesisUtterance[]>([]);

  const mark = (block: HTMLElement | null) => {
    if (marked.current === block) return;
    marked.current?.removeAttribute("data-reading");
    block?.setAttribute("data-reading", "true");
    marked.current = block;
  };

  const silence = () => {
    run.current += 1;
    // Cancelar com nada tocando estraga a fala seguinte: no Safari (WebKit até
    // 2026) só o último `speak()` toca; no Chrome e no Firefox, o primeiro se perde.
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  };

  const stop = () => {
    silence();
    position.current = 0;
    mark(null);
    setStatus("idle");
  };

  /** Enfileira tudo a partir de `index`; cada trecho, ao começar, marca o seu bloco. */
  const speakFrom = (index: number, voice: SpeechSynthesisVoice | undefined) => {
    const current = run.current;
    const chunks = queue.current.slice(index);
    utterances.current = chunks.map((chunk, offset) => {
      const utterance = new SpeechSynthesisUtterance(chunk.text);
      utterance.lang = "pt-BR";
      if (voice) utterance.voice = voice;
      utterance.onstart = () => {
        if (run.current !== current) return;
        position.current = index + offset;
        mark(chunk.block);
      };
      if (offset === chunks.length - 1) {
        utterance.onend = () => {
          if (run.current === current) stop();
        };
      }
      utterance.onerror = ({ error }) => {
        if (run.current !== current || error === "interrupted" || error === "canceled") return;
        stop();
        setStatus("failed");
      };
      return utterance;
    });
    for (const utterance of utterances.current) speechSynthesis.speak(utterance);
  };

  const play = () => {
    if (!("speechSynthesis" in globalThis)) {
      setStatus("unsupported");
      return;
    }
    const voice = portugueseVoice();
    const root = document.getElementById(targetId);
    if (status !== "paused" && root) {
      // Sem saber a voz, a do navegador pode ser de rede: vai em trechos curtos.
      const limit = voice?.localService ? Number.POSITIVE_INFINITY : REMOTE_VOICE_LIMIT;
      queue.current = chunksOf(root, limit);
      position.current = 0;
    }
    silence();
    if (queue.current.length === 0) return;
    playEvenInSilentMode();
    // O sistema pausa o sintetizador (ligação, tela bloqueada) e o cancel não tira a pausa: a fila não andaria.
    if (speechSynthesis.paused) speechSynthesis.resume();
    speakFrom(position.current, voice);
    setStatus("playing");
  };

  const pause = () => {
    silence();
    setStatus("paused");
  };

  // Sair da página (ou desmontar) cala a voz: o Chrome seguiria lendo na aba ao lado.
  useEffect(() => {
    // Safari e Chrome só carregam as vozes na primeira consulta, que volta
    // vazia: pedir já ao montar deixa a voz escolhida pronta para o clique.
    if ("speechSynthesis" in globalThis) speechSynthesis.getVoices();
    const quiet = () => {
      if (!("speechSynthesis" in globalThis)) return;
      run.current += 1;
      speechSynthesis.cancel();
    };
    globalThis.addEventListener("pagehide", quiet);
    return () => {
      globalThis.removeEventListener("pagehide", quiet);
      quiet();
    };
  }, []);

  const isActive = status === "playing" || status === "paused";

  return (
    <div data-listen-skip className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <button
        type="button"
        onClick={status === "playing" ? pause : play}
        className="inline-flex h-10 min-w-50 items-center gap-3 rounded-full bg-midnight pr-5 pl-4 text-sm font-medium text-white transition hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
      >
        {status === "playing" ? (
          <PauseIcon className="h-4 w-4 text-gold-light" />
        ) : (
          <PlayIcon className="h-4 w-4 text-gold-light" />
        )}
        {status === "playing" && "Pausar a leitura"}
        {status === "paused" && "Continuar a leitura"}
        {!isActive && "Ouvir o guia"}
      </button>
      {isActive && (
        <button
          type="button"
          onClick={stop}
          aria-label="Parar a leitura"
          title="Parar"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline text-primary transition hover:border-secondary hover:text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
        >
          <StopIcon className="h-4 w-4" />
        </button>
      )}
      <output className="text-sm text-muted-ink">{STATUS_MESSAGE[status] ?? ""}</output>
    </div>
  );
}
