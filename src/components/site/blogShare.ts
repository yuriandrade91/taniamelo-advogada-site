/** O que vai no compartilhamento de um guia: o endereço completo e as palavras que o acompanham. */
export type SharedPage = Readonly<{ url: string; title: string; summary: string }>;

export type ShareNetwork = "whatsapp" | "facebook" | "linkedin" | "x" | "email";

export type ShareLink = Readonly<{ network: ShareNetwork; label: string; href: string }>;

/**
 * Os endereços de compartilhamento de cada rede. São links comuns — abrem a
 * rede já com o guia, sem script nem SDK de terceiros na página. Facebook e
 * LinkedIn leem título, resumo e imagem das tags Open Graph do próprio guia.
 */
export function shareLinks({ url, title, summary }: SharedPage): readonly ShareLink[] {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  return [
    {
      network: "whatsapp",
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`,
    },
    {
      network: "facebook",
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      network: "linkedin",
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      network: "x",
      label: "X (Twitter)",
      href: `https://x.com/intent/post?text=${encodedTitle}&url=${encodedUrl}`,
    },
    {
      network: "email",
      label: "E-mail",
      href: `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(`${summary}\n\n${url}`)}`,
    },
  ];
}
