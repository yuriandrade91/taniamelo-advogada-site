import { redirect } from "next/navigation";
import { publicRoutes } from "@/constants/paths/routes";

/**
 * Só o `pnpm dev` passa por aqui. O pacote da Hostinger (`scripts/package-site.mjs`)
 * leva a página do escritório (`/site`) como `index.html`, e `/` no ar é ela.
 */
export default function Root() {
  redirect(publicRoutes.site);
}
