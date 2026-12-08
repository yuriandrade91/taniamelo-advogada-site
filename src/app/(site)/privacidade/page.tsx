import type { Metadata } from "next";
import { SITE_NAME, SITE_CONTACT } from "@/components/site/siteContent";
import { PublicInfoPage } from "@/components/site/PublicInfoPage";

export const metadata: Metadata = {
  title: `Aviso de Privacidade | ${SITE_NAME}`,
  description:
    "Aviso preliminar sobre os dados tratados durante a navegação e o contato com Tânia Melo Advocacia Previdenciária.",
  alternates: { canonical: "/privacidade" },
};

const whatsappUrl = `https://wa.me/55${SITE_CONTACT.whatsapp}`;

export default function PrivacyPage() {
  return (
    <PublicInfoPage
      title="Aviso de Privacidade"
      notice="Rascunho para revisão do escritório antes da publicação"
    >
      <section>
        <h2 className="text-xl font-medium text-primary">Sobre este aviso</h2>
        <p className="mt-3">
          Este aviso descreve, em caráter preliminar, como o site institucional
          de {SITE_NAME} trata informações durante a navegação e quando você
          decide entrar em contato.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-medium text-primary">
          Dados tratados neste site
        </h2>
        <p className="mt-3">
          O site não possui formulário de cadastro ou de envio de documentos. A
          infraestrutura de hospedagem pode registrar dados técnicos de acesso
          necessários à operação e à segurança, conforme as políticas do
          provedor.
        </p>
        <p className="mt-3">
          O código atual do site não instala ferramentas próprias de
          publicidade ou análise de audiência.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-medium text-primary">
          Contato pelo WhatsApp
        </h2>
        <p className="mt-3">
          Ao escolher um link de contato, você será direcionado ao WhatsApp. Se
          enviar uma mensagem, as informações nela contidas serão tratadas pelo
          WhatsApp/Meta e pelo escritório para responder ao contato. O uso do
          WhatsApp também está sujeito às políticas da própria plataforma.
        </p>
        <p className="mt-3">
          Evite enviar senhas, especialmente a senha Gov.br, ou documentos
          sensíveis sem antes confirmar o canal e a necessidade do envio.
        </p>
        <a
          href={whatsappUrl}
          className="mt-4 inline-block text-primary underline decoration-secondary underline-offset-4"
        >
          Falar com o escritório pelo WhatsApp
        </a>
      </section>

      <section>
        <h2 className="text-xl font-medium text-primary">
          Solicitações e dúvidas
        </h2>
        <p className="mt-3">
          Para dúvidas sobre este aviso ou solicitações relacionadas a dados
          pessoais, entre em contato pelo WhatsApp. O escritório avaliará a
          solicitação e responderá pelo canal adequado.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-medium text-primary">
          Revisão antes da publicação
        </h2>
        <p className="mt-3">
          Este texto é um rascunho baseado nas funcionalidades observadas no
          site. Confirme as práticas da hospedagem e revise o conteúdo antes de
          publicá-lo como aviso definitivo.
        </p>
      </section>
    </PublicInfoPage>
  );
}
