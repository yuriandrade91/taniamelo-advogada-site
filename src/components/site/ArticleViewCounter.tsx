"use client";

import { useEffect } from "react";

/**
 * O contador de leituras do WordPress (mu-plugin `padrao-do-blog.php`, no
 * repositório do CMS), que alimenta o "Mais lidos" do blog. Sem ele — o pacote
 * da Hostinger, por enquanto —, a página não conta nada.
 */
const VIEWS_URL = process.env.NEXT_PUBLIC_BLOG_VIEWS_URL;

/**
 * Conta uma leitura do guia, uma vez por sessão do navegador: recarregar a
 * página não soma de novo. Sem cookie e sem dado de quem leu — só o endereço do
 * guia. O `sendBeacon` não espera resposta nem atrasa a página.
 */
export function ArticleViewCounter({ slug }: Readonly<{ slug: string }>) {
  useEffect(() => {
    const key = `leitura:${slug}`;
    if (!VIEWS_URL || sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    navigator.sendBeacon(`${VIEWS_URL}/${slug}`);
  }, [slug]);

  return null;
}
