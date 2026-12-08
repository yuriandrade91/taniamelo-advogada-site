# Gerenciador de conteúdo do blog

> **Nota (08/12/2026):** este documento nasceu no repositório do sistema
> (`taniamelo-advocacia-frontend`). O site e o blog agora moram neste
> repositório, e a fase 4 (workflow) está pronta. Os trechos sobre o POC local
> citam caminhos como `src/components/site/blog/*.ts`, que já não existem.

Até 07/12/2026 os guias do blog moravam no código (`src/components/site/blog/*.ts`):
publicar um artigo exigia editar arquivo, rodar o build e subir o ZIP. Hoje o
blog lê só o WordPress (ver "POC local", na seção 3). Este documento
escolhe um gerenciador de conteúdo **pronto** — sem recriar a roda — e descreve,
passo a passo, como ligá-lo ao site sem perder o padrão que o blog já tem
(títulos, descrições, dados estruturados, links internos e as regras da OAB,
conferidos por teste e por `pnpm audit:site`).

**Recomendação:** WordPress *headless* num subdomínio da própria Hostinger
(`blog.taniameloadvogada.com.br`). A advogada escreve no WordPress; o site lê os
artigos pela API REST do WordPress no build; ao clicar em "Publicar", o
WordPress dispara o GitHub Actions, que gera o site, roda os testes e a
auditoria e envia tudo para a Hostinger. O WordPress nunca aparece para o
visitante nem para o Google — só o site atual.

**Requisito:** o artigo escrito no CMS vai ao ar na mesma página, com a mesma
estrutura e as mesmas regras dos 16 guias de hoje — resposta rápida, "Neste
artigo", seções, "Em resumo", perguntas frequentes, fontes oficiais, "Leia
também", ouvir e compartilhar. O CMS só guarda o texto; quem desenha é o site.
É viável, e o plano abaixo já conta com isso — ver "Viabilidade: o mesmo padrão
do blog", na seção 1.

Se não quiserem manter um WordPress, a alternativa é o **Sanity** (nuvem, sem
servidor), com o mesmo pipeline (seção "Alternativa sem servidor").

---

## O caminho mais fácil e mais rápido

**WordPress headless na Hostinger, em versão mínima: 2 a 3 dias até o
primeiro artigo novo no ar.** É a mesma recomendação deste documento, só que
deixando para depois o que não é necessário no primeiro dia:

| Faça já (versão mínima) | Deixe para depois |
| --- | --- |
| Instalar o WordPress no subdomínio e marcar "não indexar" (fase 1) | Tema que redireciona, 2FA para todos os usuários |
| Cinco campos, os que o padrão exige e o corpo não carrega: `titulo_seo`, `palavras_chave`, `resposta_rapida`, `fontes` e `relacionados`. "Em resumo" e "Perguntas frequentes" vão no próprio corpo, como H2 (cada pergunta como H3). E o *mu-plugin* que deixa no editor só os blocos do padrão (fase 2) | Campo repetível de perguntas e `revisado_em` (fase 2 completa) — até lá, "Atualizado em" é a data de publicação |
| Somar os artigos do WordPress aos 16 guias que já estão no código — o do WordPress toma o lugar do guia de mesmo endereço, os novos entram no fim; o teste de regras do blog passa a valer para eles | Migrar os 16 guias para o WordPress; gerar `llms.txt` e `index.md` no build (até lá, o guia novo não aparece nessas duas listas para agentes) |
| Publicar no WordPress e clicar em **"Run workflow"** na aba *Actions* do GitHub — o workflow da fase 4 já faz build, testes, auditoria e envio | O plugin que dispara o workflow sozinho ao publicar |

Com isso, a advogada já escreve no WordPress no fim da primeira semana, e cada
etapa adiada pode entrar depois sem refazer nada.

### Comparação de prazo

Estimativas de desenvolvimento até o primeiro artigo novo publicado, para quem
já conhece este projeto:

| Caminho | Até o 1º artigo no ar | O que se perde |
| --- | --- | --- |
| **WordPress headless, versão mínima** (recomendado) | 2 a 3 dias | Nada: é o começo do plano completo |
| WordPress headless completo (fases 1 a 5) | 5 a 7 dias | — |
| Sanity | 3 a 5 dias | Mais um fornecedor e um login; o editor é bom, mas novo para a advogada |
| Notion como CMS | 2 a 3 dias | Imagens expiram em 1 hora e precisam ser copiadas no build; formatação limitada |
| Decap CMS (no GitHub) | 2 a 3 dias | Quem escreve precisa de conta no GitHub |
| WordPress tradicional servindo o blog (sem headless) | Algumas horas | O visual do site, as regras de SEO e da OAB que hoje barram artigo fora do padrão, e os 16 guias prontos; vira um segundo site para manter |

O "WordPress tradicional" é o único mais rápido que a versão mínima, mas troca o
blog medido por um tema genérico. Só vale se a prioridade absoluta for publicar
amanhã, aceitando refazer depois.

---

## 1. O que o site precisa receber

Qualquer CMS entra pelo mesmo contrato: o tipo `BlogArticle`
(`src/components/site/blogArticles.ts`). O CMS guarda os campos; um adaptador
converte a resposta da API nesse tipo; o resto do site não muda.

| Campo do site | Regra (já testada hoje) | Onde fica no WordPress |
| --- | --- | --- |
| `title` (H1) | o assunto como a pessoa procura | título do post |
| `slug` | minúsculo, sem acento, único, não muda depois de publicado | slug do post |
| `seoTitle` | com " \| Tânia Melo", até 60 caracteres, com a palavra-chave | campo personalizado |
| `summary` | 120 a 160 caracteres | resumo (excerpt) |
| `keywords` | a primeira aparece no `seoTitle` e na resposta rápida | campo personalizado (lista) |
| `answer` | resposta rápida, 35 a 80 palavras | campo personalizado |
| `introduction`, `sections` | ao menos 4 seções, títulos únicos; em cada uma, nesta ordem: parágrafos, 1 tabela, 1 passo a passo, 1 lista, 1 nota | corpo do post: o que vem antes do primeiro `H2` é a introdução; cada `H2` abre uma seção |
| `see` ("Guia completo:" no fim da seção) | aponta para um guia que existe | corpo do post: último parágrafo da seção, só com o link para o guia |
| `conclusion` ("Em resumo") | um parágrafo | corpo do post: o `H2` "Em resumo" |
| `questions` | ao menos 3 perguntas | campo repetível (pergunta + resposta) |
| `sources` | ao menos 2 fontes oficiais (gov.br, jus.br) | campo repetível (rótulo + URL) |
| `related` | 2 ou 3 guias existentes | campo de texto: os slugs, um por linha |
| `category` | uma categoria do WordPress com guia publicado, menos a padrão ("Sem categoria") | categoria nativa (uma só); a "Descrição" dela abre a seção no índice |
| `publishedAt` | data | data do post |
| `updatedAt` | não anterior à publicação | data do último salvamento do post (decidido em 07/12/2026) |

As regras não são reescritas: o artigo do CMS entra na mesma lista
`BLOG_ARTICLES` e passa pelo mesmo teste de hoje
(`tests/unit/components/site/blogArticles.test.ts`), que o workflow roda antes
do build. Um artigo fora do padrão **derruba a publicação** e o site no ar
continua o mesmo.

### Viabilidade: o mesmo padrão do blog

**Viável, sem tela nova.** No modelo headless o WordPress não desenha nada: o
artigo vira `BlogArticle` e é desenhado pela mesma página dos 16 guias
(`src/app/(site)/blog/[slug]/page.tsx`). Saem iguais, sem código novo: o
layout, a resposta rápida, o "Neste artigo" com âncoras, tabela, passo a passo,
lista e nota, "Em resumo", perguntas frequentes, fontes oficiais, "Leia
também", anterior/próximo, "Ouvir o guia", compartilhar, tempo de leitura, os
dados estruturados (`BlogPosting`, `BreadcrumbList`, `FAQPage`), o sitemap, o
RSS e o índice por categoria. A conferência também: o teste de regras (título,
descrição, resposta rápida, 900 palavras, fontes oficiais, links internos,
nenhuma promessa de resultado) e o `pnpm audit:site` sobre o pacote.

O risco não está no desenho; está na entrada. O editor do WordPress é mais livre
que o `BlogArticle`, e o que ele permite a mais precisa ser barrado ou
convertido:

| O WordPress permite | No padrão do blog | Como fica |
| --- | --- | --- |
| Qualquer bloco: imagem, colunas, botão, vídeo | Parágrafo, título, tabela, listas e nota | Um *mu-plugin* deixa no editor só Parágrafo, Título, Lista, Tabela e Citação (fase 2); o que escapar derruba a publicação |
| Blocos em qualquer ordem e quantidade; `H3` e `H4` no meio do texto | Por seção, nesta ordem: parágrafos, 1 tabela, 1 passo a passo, 1 lista, 1 nota; `H3` só nas perguntas frequentes | O conversor exige a convenção e diz onde errou: "Seção 'Quem tem direito': parágrafo depois da tabela" |
| Negrito, itálico e link no meio do parágrafo | Texto corrido, sem marcação | Negrito e itálico viram texto simples; link no meio do parágrafo derruba a publicação — guia vai no "Guia completo", fonte vai nas fontes |
| Tabela sem linha de cabeçalho ou sem legenda | Cabeçalho e legenda sempre (a legenda dá nome à tabela rolável no celular) | O conversor recusa |
| Imagem destacada e autor por post | A mesma foto em todos os guias; "Por Tânia Melo Advocacia" | Ignorados nesta versão (autor: ver "Decisões pendentes") |
| Resumo vazio: o WordPress gera um com as primeiras 55 palavras | 120 a 160 caracteres, escritos à mão | O teste recusa (passa de 160) |
| Slug gerado do título inteiro | Curto, até 60 caracteres | O teste recusa; a autora ajusta o slug antes de publicar |
| Data de modificação que muda a cada vírgula corrigida | "Atualizado em" | `updatedAt` é a data do último salvamento: qualquer edição conta (decidido em 07/12/2026). A frase do rodapé do guia, "As regras foram conferidas na data da última atualização", passa a ir além do que a data garante — ver "Decisões pendentes" |
| Posts ordenados por data | Ordem editorial no índice e no anterior/próximo | A ordem do blog é a da data e hora de publicação no WordPress: o guia novo entra no fim, e para mudar a ordem muda-se a hora |

**Uma regra saiu do teste:** "nenhum guia órfão" (todo guia recebe link de
outro guia). No CMS, ela faria falhar a primeira publicação de todo guia novo:
outro guia só pode apontar para ele depois que ele existe — antes, é link
quebrado, que o teste também barra. A
navegação anterior/próximo já liga o guia novo, e o roteiro da fase 5 pede
incluí-lo nos relacionados de um guia parecido logo em seguida.

**Duas listas ainda são escritas à mão** e não veriam o guia novo:
`public/llms.txt` e `public/index.md`, lidas por agentes de IA. Passam a ser
geradas no build a partir de `BLOG_ARTICLES`, como o RSS (fase 3).

**O que não fica igual:** a pré-visualização. O "Visualizar" do WordPress usa o
tema do WordPress, não o site; a autora só vê o desenho final depois de
publicar. Em troca, nada fora do padrão chega ao ar: a publicação barrada não
muda o site, e o motivo aparece na aba *Actions* do GitHub.

**Custo:** cerca de meio dia a mais que um conversor sem essas travas — já
somado às estimativas deste documento.

---

## 2. Soluções prontas avaliadas

| Solução | Onde roda | Como a advogada edita | Como o site consome | Encaixe aqui |
| --- | --- | --- | --- | --- |
| **WordPress headless** (recomendada) | Hostinger, no plano atual (PHP + MySQL) | Editor do WordPress, conhecido | API REST nativa (`/wp-json/wp/v2/posts`) | Já pago, já hospedado, editor familiar, MCP oficial para IA |
| **Sanity** | Nuvem do fornecedor | Sanity Studio, muito bom para conteúdo estruturado | API GROQ + webhooks | Melhor editor estruturado; sem servidor para manter; outro fornecedor |
| **Contentful** | Nuvem do fornecedor | Interface web | API REST/GraphQL + webhooks | Maduro, mas cota gratuita pequena para um escritório |
| **Strapi / Directus / Payload** | Servidor Node próprio (a EC2, por exemplo) | Painel próprio | API REST/GraphQL | Bons, mas é mais um serviço para manter; a hospedagem compartilhada não roda Node |
| **Ghost** | Servidor próprio ou Ghost(Pro) | Editor de blog | Content API | Feito para newsletter/blog; modelo de campos pouco flexível |
| **Notion** | Nuvem | Página do Notion | API do Notion | Simples para escrever, mas imagens expiram em 1 hora e o modelo é frágil |
| **Decap / Tina** (CMS no Git) | Repositório no GitHub | Tela `/admin` que grava arquivos | Arquivos no próprio repositório | Gratuito, mas quem escreve precisa de conta no GitHub |

**Por que WordPress:** a Hostinger já roda PHP e MySQL e instala o WordPress em
poucos cliques; o editor é o mais conhecido do mercado; a API REST vem pronta;
campos personalizados saem de graça com o plugin **Secure Custom Fields** (o
fork do ACF mantido pelo WordPress.org, que inclui o campo repetível); e há um
**MCP Adapter oficial**, que permite redigir artigos com IA direto no WordPress
(seção 5).

---

## 3. Passo a passo — WordPress headless

### POC local (feito em 07/12/2026)

As fases 1 a 3, na versão mínima, rodaram numa máquina, sem Hostinger nem
GitHub Actions:

- **WordPress:** repositório `taniamelo-advocacia-cms`, ao lado deste — Docker
  (WordPress 7.1, PHP 8.3, MariaDB 11, Secure Custom Fields 6.9). O
  `./setup.sh` faz as fases 1 e 2; o *mu-plugin* `padrao-do-blog.php` traz os
  blocos permitidos e os cinco campos. Como subir: o `README.md` de lá.
- **Frontend:** `pnpm cms:pull` grava `src/components/site/blog/cmsArticles.json`,
  de onde o blog lê; o conversor está em `src/components/site/blogCms.ts`. Com
  `pnpm dev` e `pnpm cms:watch` abertos, o post salvo no WordPress aparece no
  blog local em segundos — é a pré-visualização que falta ao WordPress
  headless, mas só na máquina de quem desenvolve.
- **Só o WordPress vale:** os 16 guias foram migrados (um script temporário,
  `cms:push`, levou cada um do código para lá e depois saiu do projeto), e os
  arquivos `src/components/site/blog/*.ts` foram apagados. O
  `cmsArticles.json` versionado é a última cópia baixada: teste e build rodam
  sem o WordPress no ar.

O que se confirmou:

1. `localhost:8090/wp-json/wp/v2/posts` responde JSON (a porta 8080 é a do
   backend do sistema no local).
2. O guia do auxílio-acidente foi ao WordPress pelo `cms:push` e voltou pelo
   `cms:pull` idêntico ao do código. A resposta real da API virou o fixture
   do teste (`tests/unit/support/wordpressPost.json`).
3. Os 16 guias fazem a ida e volta pela convenção do corpo sem perder nada
   (teste): a migração cabe na convenção.
4. O editor abre o post migrado com os 48 blocos válidos e só oferece
   Parágrafo, Título, Lista, Tabela e Citação.
5. O build com o guia vindo do WordPress passa, e o `pnpm audit:site` termina
   com 0 erros.
6. Um parágrafo depois da tabela, gravado no WordPress, faz o `cms:pull` parar
   com `Post "auxilio-acidente": Seção "O que acumula com o auxílio-acidente":
   parágrafo depois da tabela`, sem tocar no `cmsArticles.json`.
7. Os 16 guias migrados voltaram pelo `cms:pull` idênticos aos do código, e os
   16 abrem no editor sem bloco inválido. A ordem editorial ficou na hora de
   publicação (01/12/2026, das 09:00 às 09:15).
8. Acima de 100 posts, a API pagina; o `cms:pull` lê todas as páginas
   (conferido com páginas de 5 posts).
9. O índice `/blog` acompanha o WordPress: as categorias (e o texto de
   abertura de cada uma) vêm de lá, um post numa categoria nova abre uma seção
   nova, e cada seção põe o guia mais recente primeiro. No topo, "Novidades"
   (os quatro publicados ou atualizados por último) e "Mais lidos"; nos
   cartões, os selos "Novo" (publicado há até 30 dias) e "Atualizado" (salvo
   depois de publicado, há até 30 dias), contados no dia do build.
10. "Mais lidos" vem de um contador próprio, no *mu-plugin*: a página do guia
    avisa `POST /wp-json/blog/v1/leituras/<endereço>` uma vez por sessão do
    navegador, sem cookie e sem dado de quem leu; robôs não contam. O total
    fica numa tabela do MySQL do WordPress (`wp_blog_leituras`), por ID do
    post — não em metadado, que o plugin de clonar copiaria. O `cms:pull`
    grava os totais em `cmsViews.json`. Só conta onde
    `NEXT_PUBLIC_BLOG_VIEWS_URL` está definida: hoje, o `env/local.env`.

Ficam para depois: a fase 4 (workflow e envio), a fase 5, o campo repetível
de perguntas, o `llms.txt`/`index.md` gerados no build (o guia novo ainda
não aparece neles, e o teste de `public/` acusa) e, na Hostinger, o contador
de leituras (a variável no build e o endereço público do WordPress).

### Fase 1 — Instalar e proteger o WordPress (meio dia)

1. No hPanel, criar o subdomínio `blog.taniameloadvogada.com.br` e instalar o
   WordPress nele pelo instalador automático, com SSL ativo.
   **Atenção à pasta:** anote onde o subdomínio fica (`public_html/cms` ou uma
   pasta própria). O envio automático do site (fase 4) não pode apagá-la. E,
   se ela ficar dentro de `public_html`, o WordPress também abre em
   `taniameloadvogada.com.br/cms/`: prefira uma pasta fora dela.
2. Em *Configurações → Leitura*, marcar "Evitar que mecanismos de busca indexem
   este site". O conteúdo só pode ser indexado no site principal — duas cópias
   do mesmo texto competem entre si no Google.
3. Em *Configurações → Links permanentes*, escolher "Nome do post"
   (`/%postname%/`). Sem isso, a API só responde em `/?rest_route=`, não em
   `/wp-json/`.
4. Instalar só o necessário: **Secure Custom Fields** e um plugin de
   autenticação em dois fatores. Desativar comentários e o tema público (um
   tema mínimo que redireciona tudo para `https://taniameloadvogada.com.br`).
5. Criar os usuários: a advogada como **Editora** (publica) e quem redige como
   **Autor** ou **Colaborador** (envia para revisão). Senhas fortes, 2FA para
   todos e atualizações automáticas ligadas.

**Pronto quando:** `blog.taniameloadvogada.com.br` redireciona para o site e
`https://blog.taniameloadvogada.com.br/wp-json/wp/v2/posts` responde JSON.

### Fase 2 — Modelar o artigo (meio dia)

1. Criar as quatro categorias do blog: *Aposentadorias*, *Contribuições e CNIS*,
   *Incapacidade e acidente*, *Pedidos e recursos*.
2. Registrar o grupo "Guia" (para posts) **em código**, no *mu-plugin*
   `padrao-do-blog.php` do repositório `taniamelo-advocacia-cms` — não no
   painel do Secure Custom Fields: o WordPress local e o da Hostinger ficam
   iguais, e a mudança fica no git. Os campos:
   `titulo_seo` (texto, máx. 47), `palavras_chave` (texto, uma por linha; a
   primeira é a principal), `resposta_rapida` (área de texto), `perguntas`
   (repetível: pergunta + resposta), `fontes` (repetível: rótulo + URL),
   `relacionados` (texto: os slugs de 2 ou 3 guias, um por linha — um campo de
   relação do WordPress não enxerga os guias que ainda estão no código) e
   `revisado_em` (data).
3. Com `show_in_rest`, os campos vêm no JSON, na chave `acf` (o SCF 6.9
   acrescenta ao lado de cada um uma chave `<campo>_source`, que o conversor
   ignora). No editor, o grupo aparece em *Caixas de metadados*, no rodapé:
   quem escreve precisa saber que está lá.
4. Combinar a escrita do corpo — é o que mantém o padrão (ver "Viabilidade" na
   seção 1):
   - o texto antes do primeiro **Título H2** é a introdução;
   - cada H2 abre uma seção; dentro dela, nesta ordem: parágrafos, uma tabela
     (com linha de cabeçalho e legenda), uma lista numerada (o passo a passo),
     uma lista e uma citação (a nota) — todos opcionais, nenhum repetido;
   - para indicar o guia completo de um assunto, o último parágrafo da seção é
     só o link para esse guia;
   - o H2 **"Em resumo"** traz um parágrafo: a conclusão;
   - na versão mínima, o H2 **"Perguntas frequentes"** traz cada pergunta como
     H3, com a resposta logo abaixo.
5. Deixar no editor só os blocos do padrão:

   ```php
   <?php // wp-content/mu-plugins/padrao-do-blog.php
   add_filter('allowed_block_types_all', fn () => [
       'core/paragraph', 'core/heading', 'core/list', 'core/list-item',
       'core/table', 'core/quote',
   ]);
   ```

**Pronto quando:** um post de teste mostra, em `/wp-json/wp/v2/posts?slug=teste`,
o conteúdo e os campos `acf` preenchidos, e o editor não oferece imagem nem
colunas.

### Fase 3 — O site lê do WordPress (2 a 3 dias)

1. Criar `scripts/cms-pull.ts` (`pnpm cms:pull`, rodado pelo `tsx`): busca os
   posts publicados, converte cada um em `BlogArticle` e grava
   `src/components/site/blog/cmsArticles.json`. Sem `CMS_API_URL`, não faz nada.
   O conversor fica em `src/components/site/blogCms.ts`, em TypeScript: usa o
   tipo e as categorias do blog, e os testes o importam por `@/`.

   ```js
   // CMS_API_URL=https://blog.taniameloadvogada.com.br/wp-json/wp/v2
   const response = await fetch(
     `${process.env.CMS_API_URL}/posts?per_page=100&orderby=date&order=asc&_embed=wp:term`,
   );
   if (!response.ok) throw new Error(`CMS respondeu ${response.status}`);
   const articles = (await response.json()).map(toBlogArticle);
   writeFileSync("src/components/site/blog/cmsArticles.json", JSON.stringify(articles, null, 2));
   ```

2. Converter o corpo com o `jsdom` (já usado pela auditoria), seguindo a
   convenção da fase 2. O que fugir dela — bloco fora da ordem ou repetido,
   imagem, `H4`, link no meio do parágrafo, tabela sem cabeçalho ou legenda,
   lista dentro de lista — interrompe o comando com o post, a seção e o motivo.
   O `jsdom` também desfaz as entidades que o WordPress grava (`&#8211;`,
   `&nbsp;`).
3. Em `blogArticles.ts`, `BLOG_ARTICLES` é a lista do `cmsArticles.json`, na
   ordem da data de publicação. Página, índice, sitemap, RSS e dados
   estruturados já leem dessa lista e continuam como estão, síncronos; no
   `output: "export"` tudo acontece no build e o site segue estático. O
   `cmsArticles.json` fica versionado com a última cópia baixada, para que
   testes e build locais rodem sem o CMS.
4. O teste `blogArticles.test.ts` passa a valer para os artigos do CMS sem
   mudança, porque eles estão em `BLOG_ARTICLES`. Só a regra "nenhum guia
   órfão" sai (ver "Viabilidade"), e entra
   uma que o tipo garantia e o JSON não garante: a categoria é uma das quatro.
   O conversor ganha testes próprios sobre HTML de exemplo (fixtures), sem rede.
5. Gerar `llms.txt` e `index.md` no build a partir de `BLOG_ARTICLES`, como o
   `feed.xml` (rota com `dynamic = "force-static"`), e tirar as versões fixas
   de `public/`.
6. Migrar os 16 guias atuais para o WordPress — feito no local, pela API REST
   com uma **senha de aplicativo** (*Usuários → Perfil*), que exige HTTPS (no
   local, liberada pelo `WP_ENVIRONMENT_TYPE` "local"). Na Hostinger, repetir
   a migração ou exportar o WordPress local (*Ferramentas → Exportar*).
7. Remover os arquivos `src/components/site/blog/*.ts` depois da migração —
   feito. O teste de regras roda sobre o `cmsArticles.json` versionado e, no
   workflow, sobre o que o `cms:pull` acabou de baixar.

**Pronto quando:** o build com os dados do WordPress gera o mesmo HTML de
hoje e `pnpm audit:site` continua com 0 erros; e um post fora da convenção
(parágrafo depois da tabela, link no meio do texto) interrompe o `cms:pull`
apontando a seção.

### Fase 4 — Publicar com um clique (feita em 08/12/2026)

O envio mora neste repositório; o aviso do WordPress, no repositório do CMS.

1. **Aviso do WordPress:** o *mu-plugin* `publicar-site.php`
   (`taniamelo-advocacia-cms`) chama `repository_dispatch` (evento
   `publicar-blog`) quando um guia é publicado, alterado ou despublicado. Só
   age onde o `wp-config.php` define `SITE_PUBLISH_REPO` e `SITE_PUBLISH_TOKEN`
   (um *fine-grained token* só deste repositório, com "Contents: Read and
   write"). Rascunho, clone, página e leitura contada não disparam.
2. **Workflow:** `.github/workflows/publicar-site.yml`. Baixa os guias do
   WordPress, roda lint, typecheck e testes (as regras do blog valem sobre o
   que acabou de ser baixado), gera o pacote, audita e envia por FTP com TLS. Roda ao
   publicar no WordPress, a cada `push` na `main`, uma vez por dia e sob
   demanda ("Run workflow", com a opção de só simular); em *pull request*,
   roda tudo menos o envio.
3. **Variáveis e segredos:** ver o README.

Decisões que mudaram em relação ao rascunho original:

- Os valores que não são sigilosos (`CMS_API_URL`, o servidor, a pasta) ficam em *variáveis*, não em segredos: o log os mostra, e o
  endereço mascarado dificultava achar o erro. Segredo é só usuário e senha.
- O plano da Hostinger (Single Web Hosting) **não tem SSH/SFTP**: o envio é FTP
  na porta 21, com TLS obrigatório (`ftp:ssl-force`) e a cadeia do certificado
  conferida. O nome do host não é conferido (servidor é IP; certificado,
  `*.hstgr.io`); o README explica o risco. Testado contra um `vsftpd` com TLS:
  o `dry-run` não altera nada, `cms/` fica intacto e o órfão é removido.
- O envio recusa um pacote vazio antes do `--delete`, e a execução manual
  tem a opção de simular (`--dry-run`).
- Rodar todo dia, sem ninguém publicar, é o que faz o selo "Novo" vencer e o
  "Mais lidos" andar: ambos são contados no dia do build.

**Pronto quando:** publicar um post de teste no WordPress coloca o artigo no ar
em poucos minutos, sem ninguém abrir o painel da Hostinger; e um post com
resumo curto demais faz o workflow falhar e o site no ar não muda.

### Fase 5 — Entrada em uso (meio dia)

1. Publicar e despublicar um artigo de teste.
2. Conferir no ar com os comandos de "Conferência depois de publicar" do
   `docs/DEPLOY.md`.
3. Mostrar à advogada onde ver se a publicação falhou (aba *Actions* do GitHub,
   ou um e-mail de falha configurado no próprio GitHub).
4. Entregar a ela uma página com a convenção do corpo (fase 2) e o roteiro de
   cada guia novo: encurtar o slug, escrever o resumo, preencher os campos,
   publicar e, em seguida, incluir o guia novo nos `relacionados` de um guia
   parecido que já esteja no WordPress.

**Estimativa total:** 5 a 7 dias de desenvolvimento — ou 2 a 3 dias na versão
mínima descrita em "O caminho mais fácil e mais rápido".

---

## 4. Alternativa sem servidor: Sanity

Para não manter WordPress (atualizações, plugins, segurança):

1. Criar o projeto no Sanity e o *schema* "guia" com os mesmos campos da seção 1
   — no Sanity, seções, perguntas e fontes são campos estruturados de verdade,
   sem converter HTML.
2. Publicar o Sanity Studio (editor) no endereço que o próprio Sanity oferece.
3. Trocar o adaptador da fase 3 por uma consulta GROQ.
4. Criar um *webhook* no Sanity que chama o mesmo `repository_dispatch` da
   fase 4. O workflow é idêntico.

Custo: há plano gratuito, com limites de uso; confirme o plano atual no site do
Sanity antes de decidir.

---

## 5. Integração com IA (LLM)

Três usos que ajudam sem tirar a revisão humana — o conteúdo é jurídico e quem
responde por ele é a advogada:

1. **Redigir rascunhos pelo MCP do WordPress.** O *MCP Adapter* oficial expõe o
   WordPress a assistentes como o Claude: pedir "escreva um rascunho sobre
   pensão por morte no padrão do blog" cria um **rascunho** no WordPress, que
   a advogada revisa e publica. O usuário do assistente deve ter papel de
   **Colaborador** (cria rascunho, não publica).
2. **Estruturar texto livre.** A advogada escreve corrido, e uma etapa com LLM
   propõe `titulo_seo`, resumo, resposta rápida e perguntas frequentes dentro
   dos limites da seção 1, gravando como sugestão no próprio post. Nada é
   publicado sem clique humano.
3. **Revisão assistida no build.** Além das regras fixas, um LLM lê o artigo e
   aponta frases que parecem promessa de resultado ou números sem fonte. Só
   aponta (comentário no workflow) — quem decide é a advogada.

Cuidados: nunca colocar dados de clientes no prompt (LGPD) — o assistente só
vê conteúdo que vai ser público; e nada de publicação automática feita por IA.

---

## 6. Cuidados de SEO na troca

- **Endereços não mudam:** os slugs da migração são os mesmos de hoje. Se um
  slug precisar mudar, criar redirecionamento 301 no `.htaccess`.
- **Uma cópia só:** o WordPress fica com "não indexar" e sem tema público; o
  canonical de todo artigo aponta para `taniameloadvogada.com.br/blog/...`.
- **Imagens:** o padrão de hoje não tem imagem no corpo (todos os guias usam a
  mesma foto), e o editor nem oferece o bloco. Se um dia tiver, subir pela
  biblioteca de mídia do WordPress e, no build, baixar para o pacote (o site
  não deve depender do subdomínio do CMS para exibir imagens).
- **Datas:** `updatedAt` é a data do último salvamento do post: qualquer
  edição atualiza o sitemap, o RSS e o selo "Atualizado".

---

## 7. Escala: o JSON no build, não um banco novo

Estudo de 07/12/2026: com o blog crescendo, valeria trocar o
`cmsArticles.json` por um banco MySQL (o plano da Hostinger oferece)?

**Os posts já estão num MySQL:** o do WordPress. O JSON não é o banco; é a
cópia que o build lê para gerar páginas estáticas. A pergunta de verdade é se
o site deveria ler o banco a cada visita.

| | 16 guias (medido) | 500 guias | 1.000 guias |
| --- | --- | --- | --- |
| `cmsArticles.json` | 141 KB (35 KB com gzip) | cerca de 4,4 MB | cerca de 9 MB |
| Vai para o navegador? | Não | Não | Não |

- **O visitante não baixa o JSON.** Ele só entra no build (páginas do blog,
  RSS, sitemap, dados estruturados — nenhum componente de navegador o
  importa); cada página leva só o próprio guia, já em HTML. Para o build,
  mesmo 9 MB são pouco, e gerar mil páginas estáticas leva minutos.
- **Os limites reais:** a API entrega até 100 posts por vez (o `cms:pull` lê
  todas as páginas); uma busca no navegador que importasse a lista inteira
  levaria o JSON ao visitante — nesse caso, gerar um índice de busca pequeno;
  e cada publicação espera o build e o envio, alguns minutos.

Ler o MySQL a cada visita pede um servidor, e o plano compartilhado não roda
Node: sobra buscar o post no navegador (o Google recebe a página vazia — perde
o SEO, razão de ser do blog), montar a página em PHP (reescrever o blog: volta
ao tema do WordPress, sem o desenho, as regras da OAB e o `audit:site`) ou
contratar um servidor Node (mais um serviço, e o site deixa de ser estático).
Os três trocam a página pronta para o Google e as regras conferidas antes do
ar por publicar alguns minutos mais rápido.

**Decisão:** o JSON no build continua. Rever se o blog passar de alguns
milhares de guias, se for preciso publicar sem esperar o build, ou se houver
conteúdo que muda por visitante (comentários, área logada).

---

## 8. Decisões pendentes

- [x] WordPress na Hostinger — decidido em 01/12/2026: a hospedagem paga já
  comporta o subdomínio do CMS. O Sanity fica como alternativa registrada.
- [ ] Quem publica: só a advogada (Editora) ou também a equipe?
- [ ] Usar IA para rascunhos (MCP) já na primeira versão?
- [x] O plano da Hostinger tem SSH/SFTP? Não: o envio usa FTP com TLS (porta 21).
- [ ] Mostrar a advogada como autora dos guias, com o número da OAB?
- [ ] O rodapé do guia diz "As regras foram conferidas na data da última
  atualização", mas a data agora muda a cada salvamento. Reescrever a frase ou
  voltar ao campo `revisado_em`?

---

## Fontes

- [Secure Custom Fields — WordPress.org](https://wordpress.org/plugins/secure-custom-fields/) e
  [campo repetível (Repeater) na documentação do SCF](https://developer.wordpress.org/secure-custom-fields/features/field/repeater/)
- [WordPress MCP Adapter — anúncio no developer.wordpress.org](https://developer.wordpress.org/news/2026/02/from-abilities-to-ai-agents-introducing-the-wordpress-mcp-adapter/) e
  [repositório WordPress/mcp-adapter](https://github.com/WordPress/mcp-adapter)
- [Notion API — arquivos expiram em 1 hora](https://developers.notion.com/reference/file-object)
- API REST do WordPress: <https://developer.wordpress.org/rest-api/>
- GitHub `repository_dispatch`: <https://docs.github.com/en/rest/repos/repos#create-a-repository-dispatch-event>
