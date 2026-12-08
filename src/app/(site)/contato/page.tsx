import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/site/PublicInfoPage";
import { SITE_CONTACT, SITE_NAME } from "@/components/site/siteContent";

export const metadata: Metadata = {
  title: `Contato | ${SITE_NAME}`,
  description:
    "Fale com Tânia Melo Advocacia Previdenciária pelo WhatsApp. Atendimento digital no Rio de Janeiro/RJ.",
  alternates: { canonical: "/contato" },
};

const whatsappUrl = `https://wa.me/55${SITE_CONTACT.whatsapp}`;

export default function ContactPage() {
  return (
    <PublicInfoPage title="Contato">
      <section>
        <h2 className="text-xl font-medium text-primary">
          Atendimento pelo WhatsApp
        </h2>
        <p className="mt-3">
          Para conversar com {SITE_NAME}, use o canal público de WhatsApp:
        </p>
        <a
          href={whatsappUrl}
          className="mt-4 inline-block text-primary underline decoration-secondary underline-offset-4"
        >
          +55 21 99527-5421
        </a>
        <p className="mt-3">
          O atendimento é digital e o escritório está localizado no Rio de
          Janeiro/RJ. Não envie senhas ou documentos sensíveis antes de
          confirmar a necessidade e o canal adequado.
        </p>
      </section>
    </PublicInfoPage>
  );
}
