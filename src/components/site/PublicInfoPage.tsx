import type { ReactNode } from "react";
import { SITE_NAME } from "./siteContent";
import { Logo } from "./shared";

type PublicInfoPageProps = {
  title: string;
  notice?: string;
  children: ReactNode;
};

export function PublicInfoPage({
  title,
  notice,
  children,
}: PublicInfoPageProps) {
  return (
    <main className="min-h-screen bg-ivory text-primary">
      <header className="border-b border-hairline">
        <div className="mx-auto flex w-[min(1000px,calc(100%-40px))] items-center justify-between gap-6 py-5">
          {/* `<a>`, não `<Link>`: no pacote não há os `.txt` de navegação do Next, e `/`
              é a página do escritório — o navegador pede a página de verdade. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- ver o comentário acima */}
          <a href="/" aria-label={`${SITE_NAME} — página inicial`}>
            <Logo tone="blue" className="h-[68px] w-[128px] object-contain" />
          </a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- idem */}
          <a href="/" className="text-sm text-muted-ink hover:text-primary">
            Voltar ao site
          </a>
        </div>
      </header>

      <article className="mx-auto w-[min(760px,calc(100%-40px))] py-16">
        {notice && (
          <p className="mb-6 text-sm font-medium tracking-wide text-secondary uppercase">
            {notice}
          </p>
        )}
        <h1 className="text-4xl font-light">{title}</h1>
        <div className="mt-10 space-y-8 text-base leading-7 text-muted-ink">
          {children}
        </div>
      </article>
    </main>
  );
}
