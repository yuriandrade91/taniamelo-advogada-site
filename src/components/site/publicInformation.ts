import {
  FAQ,
  PRACTICE_AREAS,
  SERVICES,
  SITE_CONTACT,
} from "./siteContent";

/**
 * O que o escritório publica para agentes: a ferramenta WebMCP da página e o
 * servidor MCP da hospedagem (`hosting/mcp.php`, que lê o
 * `informacoes-publicas.json` gerado a partir daqui) respondem o mesmo.
 */
export const PUBLIC_INFORMATION_TOPICS = ["servicos", "duvidas", "contato"] as const;

export type PublicInformationTopic = (typeof PUBLIC_INFORMATION_TOPICS)[number];

const services = [...SERVICES, ...PRACTICE_AREAS].map(
  ({ title, summary, question }) => ({ title, summary, question }),
);

export function getPublicInformation({ topic }: { topic: PublicInformationTopic }) {
  switch (topic) {
    case "servicos":
      return { services };
    case "duvidas":
      return { questions: FAQ };
    case "contato":
      return {
        channel: "WhatsApp",
        telephone: `+55${SITE_CONTACT.whatsapp}`,
        url: `https://wa.me/55${SITE_CONTACT.whatsapp}`,
      };
    default:
      throw new Error("Tema de informação pública não reconhecido.");
  }
}
