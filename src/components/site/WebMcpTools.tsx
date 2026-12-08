import {
  PUBLIC_INFORMATION_TOPICS,
  getPublicInformation,
} from "./publicInformation";

const TOOL = {
  name: "informacoes_publicas",
  title: "Informações públicas do escritório",
  description:
    "Consulta serviços previdenciários, dúvidas frequentes ou o canal público de contato do escritório. Esta ferramenta apenas lê informações já publicadas no site.",
  inputSchema: {
    type: "object",
    properties: {
      topic: { type: "string", enum: PUBLIC_INFORMATION_TOPICS },
    },
    required: ["topic"],
    additionalProperties: false,
  },
  annotations: { readOnlyHint: true },
};

const ANSWERS = Object.fromEntries(
  PUBLIC_INFORMATION_TOPICS.map((topic) => [topic, getPublicInformation({ topic })]),
);

/** JSON seguro dentro de `<script>`: um `</script>` no texto não fecha a tag. */
const inlineJson = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

/**
 * O registro da ferramenta, como script solto no HTML. Ele roda enquanto o
 * navegador lê a página, antes do fim do carregamento. Num `useEffect`, o
 * registro esperava o React hidratar: com a CPU 4x mais lenta, chegava depois
 * do `load`, e o scanner da Cloudflare (que olha no carregamento) não via
 * ferramenta nenhuma.
 *
 * A especificação atual põe o `modelContext` no `document`; a prévia do Chrome,
 * e o verificador da hospedagem, no `navigator`. As respostas vão prontas no
 * HTML: são as mesmas que `getPublicInformation` e o `mcp.php` devolvem.
 */
export const webMcpScript = () =>
  `(function(){var c=document.modelContext||navigator.modelContext;if(!c)return;` +
  `var a=${inlineJson(ANSWERS)},t=${inlineJson(TOOL)};` +
  `t.execute=function(i){if(!i||!Object.prototype.hasOwnProperty.call(a,i.topic))` +
  `throw new Error("Tema de informação pública não reconhecido.");return a[i.topic]};` +
  `try{var r=Promise.resolve(c.registerTool(t));if(c.waitForToolsUntil)c.waitForToolsUntil(r);` +
  `r.catch(function(e){reportError(e)})}catch(e){reportError(e)}})();`;

/** A ferramenta WebMCP da página inicial: só lê o que o site já publica. */
export function WebMcpTools() {
  return <script dangerouslySetInnerHTML={{ __html: webMcpScript() }} />;
}
