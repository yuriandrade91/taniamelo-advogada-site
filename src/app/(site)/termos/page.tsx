import type { Metadata } from "next";
import Link from "next/link";
import { PublicInfoPage } from "@/components/site/PublicInfoPage";
import { SITE_NAME } from "@/components/site/siteContent";

export const metadata: Metadata = {
  title: `Termos de Uso | ${SITE_NAME}`,
  description:
    "Termos para uso do site institucional de Tânia Melo Advocacia Previdenciária.",
  alternates: { canonical: "/termos" },
};

export default function TermsPage() {
  return (
    <PublicInfoPage
      title="Termos de Uso"
      notice="Rascunho para revisão do escritório antes da publicação"
    >
      <section>
        <h2 className="text-xl font-medium text-primary">
          Finalidade das informações
        </h2>
        <p className="mt-3">
          O conteúdo publicado por {SITE_NAME} tem caráter geral e informativo.
          Ele não substitui a análise individual de documentos, do histórico
          previdenciário ou das regras aplicáveis a cada caso.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-medium text-primary">
          Relação profissional
        </h2>
        <p className="mt-3">
          A navegação pelo site ou o acesso às informações não estabelece, por
          si só, uma relação profissional entre o visitante e o escritório.
          Orientações sobre um caso concreto dependem de contato e análise
          próprios.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-medium text-primary">
          Links e atualização
        </h2>
        <p className="mt-3">
          O site pode indicar páginas e serviços de terceiros, sujeitos às
          condições e políticas de seus próprios responsáveis. O conteúdo pode
          ser atualizado sem aviso prévio.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-medium text-primary">Contato</h2>
        <p className="mt-3">
          Para dúvidas sobre estes termos, use a{" "}
          <Link
            href="/contato"
            className="text-primary underline decoration-secondary underline-offset-4"
          >
            página de contato
          </Link>
          .
        </p>
      </section>
    </PublicInfoPage>
  );
}
