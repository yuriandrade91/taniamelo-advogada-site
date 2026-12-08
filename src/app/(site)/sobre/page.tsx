import type { Metadata } from "next";
import Link from "next/link";
import { PublicInfoPage } from "@/components/site/PublicInfoPage";
import { SITE_NAME } from "@/components/site/siteContent";

export const metadata: Metadata = {
  title: `Sobre | ${SITE_NAME}`,
  description:
    "Conheça Tânia Melo Advocacia Previdenciária, com atuação em orientação sobre direitos e benefícios do INSS.",
  alternates: { canonical: "/sobre" },
};

export default function AboutPage() {
  return (
    <PublicInfoPage title="Sobre o escritório">
      <section>
        <h2 className="text-xl font-medium text-primary">{SITE_NAME}</h2>
        <p className="mt-3">
          O escritório atua na área previdenciária e orienta pessoas que
          precisam compreender seus direitos, planejar a aposentadoria ou
          buscar benefícios relacionados ao INSS.
        </p>
        <p className="mt-3">
          Cada situação depende da análise individual do histórico e dos
          documentos disponíveis. As informações deste site são gerais e não
          substituem essa análise.
        </p>
      </section>
      <p>
        <Link
          href="/contato"
          className="text-primary underline decoration-secondary underline-offset-4"
        >
          Entre em contato com o escritório
        </Link>
      </p>
    </PublicInfoPage>
  );
}
