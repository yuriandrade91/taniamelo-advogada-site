import {
  FAQ,
  PRACTICE_AREAS,
  SERVICES,
  SITE_CONTACT,
  SITE_NAME,
  SITE_SOCIALS,
} from "./siteContent";
import { SITE_URL } from "@/constants/site";

const address = {
  "@type": "PostalAddress",
  addressLocality: "Rio de Janeiro",
  addressRegion: "RJ",
  addressCountry: "BR",
};

/** O escritório no grafo de dados estruturados: o blog aponta para o mesmo nó. */
export const SITE_ORGANIZATION_ID = `${SITE_URL}/#organization`;

export const SITE_LOGO_URL = `${SITE_URL}/svg/tania/blue-logo.svg`;

export function getSiteStructuredData() {
  const phone = `+55${SITE_CONTACT.whatsapp}`;
  const organizationId = SITE_ORGANIZATION_ID;
  const personId = `${SITE_URL}/#tania-melo`;
  const services = [...SERVICES, ...PRACTICE_AREAS];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        inLanguage: "pt-BR",
        publisher: { "@id": organizationId },
      },
      {
        "@type": ["Organization", "LegalService"],
        "@id": organizationId,
        name: SITE_NAME,
        url: SITE_URL,
        logo: SITE_LOGO_URL,
        image: `${SITE_URL}/photos/tania-no-escritorio.jpg`,
        address,
        sameAs: SITE_SOCIALS.map((social) => social.href),
        telephone: phone,
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "Atendimento via WhatsApp",
          telephone: phone,
          url: `https://wa.me/55${SITE_CONTACT.whatsapp}`,
          availableLanguage: "Portuguese",
        },
        employee: { "@id": personId },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Serviços previdenciários",
          itemListElement: services.map((service) => ({
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: service.title,
              description: service.summary,
              provider: { "@id": organizationId },
            },
          })),
        },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: "Tânia Melo",
        jobTitle: "Advogada previdenciária",
        address,
        sameAs: SITE_SOCIALS.map((social) => social.href),
        worksFor: { "@id": organizationId },
      },
    ],
  };
}

export function getFaqStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${SITE_URL}/#perguntas-frequentes`,
    url: SITE_URL,
    inLanguage: "pt-BR",
    mainEntity: FAQ.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
