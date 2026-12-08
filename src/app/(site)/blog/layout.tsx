import { preload } from "react-dom";
import { SITE_NAME } from "@/components/site/siteContent";
import { Logo } from "@/components/site/shared";
import { publicRoutes } from "@/constants/paths/routes";

/** `rel`: os tipos do HTML que dizem a um agente qual página é a política e quais são os termos. */
const FOOTER_LINKS = [
  { href: publicRoutes.about, label: "Sobre" },
  { href: publicRoutes.contact, label: "Contato" },
  { href: publicRoutes.privacy, label: "Privacidade", rel: "privacy-policy" },
  { href: publicRoutes.terms, label: "Termos de uso", rel: "terms-of-service" },
];

/**
 * A moldura de todas as páginas do blog.
 *
 * Os links são `<a>`, não `next/link`. No pacote da Hostinger o site é HTML
 * estático, sem os `.txt` de navegação do Next: o `<Link>` buscaria esses
 * arquivos, levaria 404 (erro no console) e só então recarregaria a página.
 * E `/` no app é o redirecionador do sistema; no pacote, é a página do
 * escritório — com `<a>`, o navegador sempre pede a página de verdade.
 */
export default function BlogLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Os pesos que aparecem antes da rolagem (títulos em 300, texto em 400). Com
  // `font-display: swap` e sem preload, o título grande do índice era desenhado
  // na fonte reserva e redesenhado na Jost: CLS de 0,105 medido em 4G lento.
  for (const weight of ["Light", "Regular"]) {
    preload(`/fonts/Jost-${weight}.ttf`, { as: "font", type: "font/ttf", crossOrigin: "" });
  }

  return (
    <>
      <header className="border-b border-hairline bg-ivory">
        <div className="mx-auto flex w-[min(1400px,calc(100%-100px))] items-center justify-between gap-6 py-5 max-[760px]:w-[calc(100%-40px)]">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- "/" no pacote é a página do escritório; ver o comentário acima */}
          <a href="/" aria-label={`${SITE_NAME} — página inicial`}>
            <Logo tone="blue" className="h-[68px] w-[128px] object-contain" />
          </a>
          <nav aria-label="Principal" className="flex items-center gap-7">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- idem */}
            <a href="/" className="text-sm text-muted-ink transition hover:text-primary">
              Início
            </a>
            <a
              href={publicRoutes.blog}
              className="border-b border-secondary py-2 text-sm font-medium text-primary"
            >
              Blog
            </a>
            <a
              href={publicRoutes.contact}
              className="text-sm text-muted-ink transition hover:text-primary"
            >
              Contato
            </a>
          </nav>
        </div>
      </header>

      {children}

      <footer className="border-t border-hairline bg-ivory">
        <div className="mx-auto flex w-[min(1400px,calc(100%-100px))] flex-col justify-between gap-4 py-8 text-sm text-muted-ink sm:flex-row max-[760px]:w-[calc(100%-40px)]">
          <p>
            Tânia Melo <span className="text-secondary">/</span> Advocacia
            previdenciária
          </p>
          <nav aria-label="Institucional" className="flex flex-wrap gap-x-6 gap-y-2">
            {FOOTER_LINKS.map(({ href, label, rel }) => (
              <a
                key={href}
                href={href}
                rel={rel}
                className="underline decoration-secondary underline-offset-4 transition hover:text-primary"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </footer>
    </>
  );
}
