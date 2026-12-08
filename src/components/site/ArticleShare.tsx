"use client";

import { useState, useSyncExternalStore, type ComponentType } from "react";
import type { IconProps } from "@/components/ui/icons/Svg";
import { shareLinks, type ShareNetwork, type SharedPage } from "./blogShare";
import {
  CheckIcon,
  FacebookIcon,
  LinkIcon,
  LinkedInIcon,
  MailIcon,
  ShareIcon,
  WhatsAppIcon,
  XIcon,
} from "./siteIcons";

const NETWORK_ICONS: Record<ShareNetwork, ComponentType<IconProps>> = {
  whatsapp: WhatsAppIcon,
  facebook: FacebookIcon,
  linkedin: LinkedInIcon,
  x: XIcon,
  email: MailIcon,
};

const BUTTON_CLASS =
  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline text-primary transition hover:border-secondary hover:text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary";

const noSubscription = () => () => {};

/**
 * O compartilhamento nativo (a folha do celular, onde estão Instagram,
 * Telegram e o resto) só existe em parte dos navegadores. No servidor a
 * resposta é "não": o botão só entra depois de montar, no fim da fila, sem
 * empurrar os outros.
 */
function useCanShareNatively() {
  return useSyncExternalStore(
    noSubscription,
    () => typeof navigator.share === "function",
    () => false,
  );
}

type CopyState = "idle" | "copied" | "failed";

const COPY_STATUS: Record<CopyState, string> = {
  idle: "",
  copied: "Link copiado.",
  failed: "Não foi possível copiar o link.",
};

/** Os botões de compartilhar um guia: as redes, o link copiado e, onde houver, a folha do aparelho. */
export function ArticleShare({ page, label = "Compartilhe" }: Readonly<{ page: SharedPage; label?: string }>) {
  const canShareNatively = useCanShareNatively();
  const [copy, setCopy] = useState<CopyState>("idle");

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(page.url);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  };

  const shareNatively = async () => {
    try {
      await navigator.share({ title: page.title, text: page.summary, url: page.url });
    } catch {
      // Fechar a folha sem escolher também rejeita: nada a avisar.
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="text-sm text-muted-ink">{label}</span>
      <ul className="flex flex-wrap items-center gap-2">
        {shareLinks(page).map(({ network, label: name, href }) => {
          const Icon = NETWORK_ICONS[network];
          return (
            <li key={network}>
              <a
                href={href}
                target={network === "email" ? undefined : "_blank"}
                rel="noopener noreferrer"
                aria-label={`Compartilhar por ${name}`}
                title={name}
                className={BUTTON_CLASS}
              >
                <Icon className="h-4.5 w-4.5" />
              </a>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={copyLink}
            aria-label="Copiar o link do guia"
            title="Copiar link"
            className={BUTTON_CLASS}
          >
            {copy === "copied" ? (
              <CheckIcon className="h-4.5 w-4.5 text-secondary" />
            ) : (
              <LinkIcon className="h-4.5 w-4.5" />
            )}
          </button>
        </li>
        {canShareNatively && (
          <li>
            <button
              type="button"
              onClick={shareNatively}
              aria-label="Compartilhar em outros aplicativos"
              title="Outros aplicativos"
              className={BUTTON_CLASS}
            >
              <ShareIcon className="h-4.5 w-4.5" />
            </button>
          </li>
        )}
      </ul>
      <output className="text-sm text-muted-ink">{COPY_STATUS[copy]}</output>
    </div>
  );
}
