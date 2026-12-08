import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";
import { SITE_URL } from "@/constants/site";
import { getSiteStructuredData } from "@/components/site/siteStructuredData";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Tânia Melo Advocacia Previdenciária",
  description:
    "Advocacia previdenciária para orientar você sobre aposentadorias e benefícios do INSS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // `class` + `data-theme` são exigidos pelo tema do HeroUI v3.
    // A fonte Jost e as cores vêm dos tokens em globals.css (@theme).
    <html lang="pt-BR" className="light" data-theme="light">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getSiteStructuredData()),
          }}
        />
      </head>
      <body className="bg-background text-foreground antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
