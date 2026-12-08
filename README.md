# Tânia Melo Advocacia — site e blog

O site do escritório (`taniameloadvogada.com.br`): a página institucional, Sobre,
Contato, Privacidade, Termos e o blog de guias. Next.js 16 exportado como HTML
estático, servido pela Hostinger. Nada do sistema interno mora aqui — ele fica
no `taniamelo-advocacia-frontend`.

## Como o conteúdo chega ao ar

```
WordPress (blog.…) ──aviso ao salvar──▶  GitHub Actions  ──FTPS──▶  Hostinger
 a advogada escreve                       baixa os guias           site estático
                                          confere as regras
                                          gera e audita o site
```

O WordPress só guarda o texto; quem desenha é este site. O workflow
`.github/workflows/publicar-site.yml` baixa os guias pela API REST, roda lint,
typecheck e os testes (as regras do blog: título, resumo, fontes oficiais,
nenhuma promessa de resultado — Provimento 205/2021 da OAB), gera o pacote,
audita o HTML e só então envia. **Guia fora do padrão derruba a publicação, e o
site no ar continua o mesmo**; o motivo aparece na aba *Actions*.

O workflow roda:

| Quando | O que faz |
| --- | --- |
| Um guia é publicado, alterado ou despublicado no WordPress | Publica (`repository_dispatch`, evento `publicar-blog`) |
| `push` na `main` | Publica |
| Todo dia, 06:00 de Brasília | Publica: o selo "Novo" vence e o "Mais lidos" muda sem ninguém publicar |
| *Pull request* | Confere tudo, **sem enviar** |
| **Run workflow** (aba *Actions*) | Publica; com `dry_run` marcado, só lista o que seria enviado e apagado |

Publicações que chegam durante um envio esperam na fila (a fila guarda só a mais
nova, que já leva as outras). O ZIP de cada execução fica 14 dias em
*Artifacts*: dá para reenviá-lo à mão pelo gerenciador de arquivos da Hostinger.

## Configurar o GitHub (uma vez)

Em *Settings → Secrets and variables → Actions*, ou pelo `gh`:

| Nome | Tipo | Valor |
| --- | --- | --- |
| `CMS_API_URL` | variável | `https://blog.taniameloadvogada.com.br/wp-json/wp/v2` |
| `HOSTINGER_HOST` | variável | servidor FTP, do hPanel (*Arquivos → Contas FTP*): `45.132.157.117` |
| `HOSTINGER_USER` | **segredo** | usuário FTP (`u535167970`) |
| `HOSTINGER_PASSWORD` | **segredo** | senha FTP (o hPanel não a mostra: redefina-a em *Contas FTP*) |
| `HOSTINGER_PORT` | variável, opcional | padrão `21` |
| `HOSTINGER_DIR` | variável, opcional | padrão `public_html` |
| `BLOG_VIEWS_URL` | variável, opcional | `https://blog.taniameloadvogada.com.br/wp-json/blog/v1/leituras`; sem ela a página do guia não conta leituras e o "Mais lidos" fica vazio |

```sh
gh variable set CMS_API_URL --body "https://blog.taniameloadvogada.com.br/wp-json/wp/v2"
gh variable set HOSTINGER_HOST --body "45.132.157.117"
gh secret set HOSTINGER_USER
gh secret set HOSTINGER_PASSWORD
```

Sem `CMS_API_URL` o workflow falha de propósito: o build usaria a última cópia
versionada dos guias e publicaria conteúdo velho sem avisar.

**O envio é FTP com TLS, não SFTP**: o plano *Single Web Hosting* não tem
SSH, então não existe SFTP nem `known_hosts` (a porta 65002 não serve aqui). O
`lftp` roda com `ftp:ssl-force`: se o servidor não oferecer TLS, ele recusa
conectar em vez de mandar a senha aberta. Ele confere a **cadeia** do certificado
(Let's Encrypt), mas **não o nome do host**: o servidor é um IP e o certificado é
de `*.hstgr.io`, então o nome nunca bateria. Quem se colocasse no caminho com
qualquer certificado válido de outro domínio poderia ler a senha; se isso
importar, use uma conta FTP só para o site, limitada a `public_html`, e troque a
senha de tempos em tempos. Um plano com SSH resolve de vez (volta ao SFTP).

## O primeiro envio

O `--delete` do envio apaga do servidor o que não está no pacote. Antes de
confiar nele:

1. Em *Actions → Publicar site → Run workflow*, marque **dry_run**. O log lista
   cada arquivo que subiria e cada um que seria removido, sem alterar nada.
2. Confira a lista. O WordPress (`blog.taniameloadvogada.com.br`) mora em `public_html/cms`
   (`/home/u535167970/domains/taniameloadvogada.com.br/public_html/cms`): nenhuma
   linha dele pode aparecer como removida — o `--exclude-glob cms/` o protege.
   Qualquer outra coisa que esteja em `public_html` e não faça parte do site
   (o `default.php` da Hostinger, por exemplo) **aparece como removida**: salve-a
   antes, se importar. Se o caminho FTP não começar em `public_html`, ajuste a
   variável `HOSTINGER_DIR`.
3. Rode de novo, sem `dry_run`, e confira o site no ar (abaixo).

O envio leva `.htaccess`, `.well-known/` e `mcp.php`: acaba o upload manual do
ZIP e o problema dos arquivos ocultos que não chegavam.

## Conferência depois de publicar

```sh
B=https://taniameloadvogada.com.br
curl -s -o /dev/null -w "%{http_code}\n" $B/sobre                           # 200
curl -s -o /dev/null -w "%{http_code}\n" $B/blog                            # 200 (sem loop)
curl -s -o /dev/null -w "%{http_code}\n" $B/blog/aposentadoria-por-idade    # 200
curl -sI -H "Accept: text/markdown" $B/ | grep -iE "content-type|^link"     # text/markdown + Link
curl -s -o /dev/null -w "%{http_code}\n" $B/.well-known/mcp/server-card.json # 200
curl -s -o /dev/null -w "%{http_code} %{content_type}\n" $B/.well-known/api-catalog # 200 application/linkset+json
curl -s -o /dev/null -w "%{http_code}\n" $B/sobre/__next._tree.txt          # 404 (não 500)
curl -s -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' $B/mcp.php            # lista a ferramenta
```

## O lado do WordPress

No repositório `taniamelo-advocacia-cms`, o *mu-plugin* `publicar-site.php` avisa
o GitHub ao salvar um guia. Ele só age onde o `wp-config.php` da Hostinger
define:

```php
define('SITE_PUBLISH_REPO', '<dono>/taniamelo-advogada-site');
define('SITE_PUBLISH_TOKEN', '<token>');
```

O token é um *fine-grained token* do GitHub, **só deste repositório**, com a
permissão *Contents: Read and write* (é o que a API de `repository_dispatch`
exige). Se o aviso falhar, o salvamento não é impedido: o erro vai para o log do
PHP, e o workflow roda de qualquer jeito uma vez por dia.

Rascunho, clone, página e leitura contada não disparam. Mudar só o nome ou a
descrição de uma categoria também não: vale no próximo envio.

## Desenvolver

```sh
pnpm install
pnpm dev            # http://localhost:3001 → /site
pnpm cms:pull       # baixa os guias do WordPress (precisa de env/cms.local.env)
pnpm cms:watch      # com o pnpm dev aberto: cada guia salvo no WordPress aparece sozinho
pnpm lint && pnpm typecheck && pnpm test
pnpm build:site-zip && pnpm audit:site    # o mesmo que o workflow faz
```

`env/cms.example.env` é o modelo do `env/cms.local.env` (ignorado pelo git). O
WordPress local sobe pelo `./setup.sh` do repositório do CMS, em
`http://localhost:8090`.

O `pnpm cms:pull` grava, em `src/components/site/blog/`, os guias
(`cmsArticles.json`), as categorias (`cmsCategories.json`) e as leituras
(`cmsViews.json`), e acrescenta o guia novo às listas de `public/llms.txt` e
`public/index.md`, que agentes de IA leem (o resto desses dois arquivos é
escrito à mão). Os JSONs versionados são a **última cópia baixada**: teste e
build rodam sem o WordPress no ar. Commitar a cópia nova é opcional — o
workflow baixa a sua própria.

Mais: `docs/CMS.md` (a decisão pelo WordPress, a convenção do corpo do guia e o
POC) e `docs/BLOG_SEO.md` (os guias diante dos critérios do Google).
