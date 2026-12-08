import {
  getPublicInformation,
  PUBLIC_INFORMATION_TOPICS,
} from "@/components/site/publicInformation";

export const dynamic = "force-static";

/**
 * Sai como arquivo no build. É de onde o servidor MCP da hospedagem
 * (`hosting/mcp.php`) lê as respostas: o conteúdo continua num lugar só, o
 * `siteContent.ts`, e o PHP não guarda uma cópia que envelheceria.
 */
export function GET() {
  return Response.json(
    Object.fromEntries(
      PUBLIC_INFORMATION_TOPICS.map((topic) => [topic, getPublicInformation({ topic })]),
    ),
  );
}
