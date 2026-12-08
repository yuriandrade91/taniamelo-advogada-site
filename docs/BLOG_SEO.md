# Os guias do blog diante dos critérios do Google

Conferência feita em 02/12/2026 contra a documentação oficial do Google Search
Central (links no fim). Ela vale para os 16 guias — hoje escritos no
WordPress (`docs/CMS.md`) — e para todo guia novo.

Previdência é tema **YMYL** ("Your Money or Your Life"): mexe com a renda das
pessoas. Nesses temas o Google pesa mais **confiança** (o "T" de E-E-A-T), e
confiança vem de três perguntas: **quem** escreveu, **como** foi feito e **por
quê**. A parte técnica do blog está em dia; o que falta está nessas três
perguntas e depende de pessoa, não de código.

## Resumo

| Situação | Quantos critérios |
|---|---|
| ✅ Atendido e coberto por teste ou auditoria | 15 |
| ⚠️ Atendido em parte | 3 |
| ❌ Falta, e depende do escritório | 4 |

## O que já está atendido

| Critério do Google | Como o blog atende | Quem vigia |
|---|---|---|
| Título descritivo, único e com o nome do site no fim | `seoTitle` + " \| Tânia Melo"; um por guia | `blogArticles.test.ts` |
| `<h1>` visível e coerente com o `<title>` | O `<h1>` é o título do guia | página do guia |
| Meta description única, que resume a página | `summary`, uma por guia | `blogArticles.test.ts` |
| Responder o que a pessoa procurou, sem obrigar nova busca | "Resposta rápida" no topo, passo a passo, perguntas frequentes | `blogArticles.test.ts` |
| Fontes claras e verificáveis | "Fontes oficiais" com links para Planalto, gov.br e STJ; `citation` no JSON-LD | `blogArticles.test.ts` |
| Sem promessa de resultado nem título sensacionalista | Proibido nos guias (Provimento 205/2021 da OAB) | `blogArticles.test.ts` |
| Dados estruturados de artigo com datas e fuso | `BlogPosting` com `datePublished`/`dateModified` em ISO 8601 com -03:00 | `blogStructuredData.test.ts` |
| Imagens do artigo em 16:9, 4:3 e 1:1, acima de 50 mil pixels | `public/photos/blog/justice-*.jpg` no `image` do `BlogPosting` | `blogStructuredData.test.ts` |
| Trilha de navegação | `BreadcrumbList` Início › Blog › guia | `blogStructuredData.test.ts` |
| Endereço legível e estável | `/blog/aposentadoria-por-idade`, sem acento; `canonical` próprio | `blogArticles.test.ts` |
| Descoberta pelo robô | `sitemap.xml` com data de cada guia, RSS e `robots.txt` liberado | `sitemap.test.ts`, `audit:site` |
| Links internos entre guias | "Leia também", "Guia completo" e anterior/próximo; nenhum guia órfão | `blogArticles.test.ts` |
| Idioma declarado | `<html lang="pt-BR">`, `inLanguage` no JSON-LD | layout raiz |
| Experiência da página: Core Web Vitals e celular | LCP ≈ 1,9 s e CLS ≈ 0 em 4G lento; sem rolagem lateral | medição com Playwright |
| Acessibilidade | Tabelas com cabeçalho e foco, botões com nome, "Ouvir o guia" | testes dos componentes |

## O que está atendido em parte

- **Perguntas frequentes.** O Google **deixou de mostrar** o resultado rico de
  FAQ em 7/5/2026. A marcação `FAQPage` continua porque não atrapalha e
  descreve a página para outros buscadores e para agentes de IA, mas não traz
  mais o destaque no Google. As perguntas valem pelo leitor, não pelo selo.
- **Imagem relevante.** Os 16 guias usam a mesma foto da balança. O Google
  pede imagem que represente o artigo. Uma foto própria por tema, ou do
  escritório e da equipe, ajudaria, e é trabalho de fotografia, não de código.
- **Tamanho do texto.** O teste exige 900 palavras por guia, mas essa é uma régua
  nossa de profundidade. O Google diz que **não tem número preferido** e trata
  "escrever para bater contagem" como sinal de alerta. Regra para quem
  escreve: ir até onde a pergunta do leitor acaba, nunca encher linguiça para
  passar no teste.

## O que falta, e depende do escritório

1. **Autoria de pessoa real (quem).** Hoje o autor é o escritório
   (`Organization`). Em tema YMYL, o sinal mais forte é um advogado
   identificado: nome, número da OAB e link para uma página que o descreva.
   O Google proíbe autoria enganosa, então só troque o autor para a Dra. Tânia
   (`Person`, com `jobTitle` e o perfil em `/sobre`) **depois** que ela tiver
   lido e assinado cada guia. O campo do número da OAB no site está vazio, e o
   Código de Ética da OAB também exige esse número na publicidade.
2. **Revisão humana antes de publicar (como).** Os guias foram redigidos com
   apoio de IA a partir das leis conferidas no Planalto. Para conteúdo feito
   com IA, o Google pede checagem manual de cada fato, com mais rigor ainda em
   tema YMYL. Publicar 16 textos de uma vez sem essa revisão é o cenário que
   a política de "conteúdo em escala" (scaled content abuse) descreve. A
   ordem certa:
   - a advogada lê e corrige cada guia;
   - a data de atualização muda **só** quando o texto muda (trocar a data
     para parecer novo também é sinal de alerta);
   - o rodapé do guia ganha "Revisado por Dra. Tânia Melo, OAB/UF nº …,
     em …".

   Dizer como o texto foi feito é recomendado, não obrigatório. A decisão
   sobre mencionar a IA é do escritório.
3. **Experiência própria (o primeiro E de E-E-A-T).** Os guias explicam a lei
   com correção, mas qualquer site pode explicar a lei. O que só o escritório
   tem é a prática: o erro de CNIS que mais aparece, o documento que o INSS
   mais recusa, quanto tempo um recurso tem levado. Uma observação assim por
   guia ("Na prática do escritório…"), **sem nome de cliente** e sem prometer
   resultado, é o que diferencia o blog dos concorrentes.
4. **Confiança do site como um todo.** A home ainda diz "98% dos processos
   ganhos". Uma afirmação que ninguém consegue verificar pesa contra a
   confiança aos olhos do avaliador do Google, e a OAB também a veda (já
   apontado antes). Vale tirar antes de divulgar o blog.

## Para cada guia novo

- [ ] A pessoa que procura isso sai sabendo o próximo passo sem precisar buscar de novo.
- [ ] Cada número, prazo e artigo de lei confere com a fonte oficial citada.
- [ ] Foi lido por advogado antes de publicar.
- [ ] Título diz o que o texto entrega; sem "garantido", "100%", "ganhe".
- [ ] Traz ao menos uma observação da prática do escritório.
- [ ] `pnpm test` e `pnpm audit:site` limpos.
- [ ] Depois de publicar: Inspeção de URL no Search Console e "Solicitar indexação".

## Fontes

- [Criar conteúdo útil, confiável e feito para pessoas](https://developers.google.com/search/docs/fundamentals/creating-helpful-content): perguntas de autoavaliação, E-E-A-T, YMYL, quem/como/por quê, contagem de palavras e datas
- [Uso de conteúdo gerado por IA](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content): checagem manual e conteúdo em escala
- [Dados estruturados de artigo](https://developers.google.com/search/docs/appearance/structured-data/article): autor, imagens em 16:9/4:3/1:1 e datas com fuso
- [Links de título](https://developers.google.com/search/docs/appearance/title-link): `<title>` sem limite fixo, único, coerente com o `<h1>`
- [Snippets e meta description](https://developers.google.com/search/docs/appearance/snippet)
- [Dados estruturados de FAQ](https://developers.google.com/search/docs/appearance/structured-data/faqpage): fim do resultado rico em 7/5/2026
- [Search Engine Journal: Google drops FAQ rich results](https://www.searchenginejournal.com/google-drops-faq-rich-results/574429/)
