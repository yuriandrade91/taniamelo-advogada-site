import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  BLOG_ARTICLES,
  BLOG_FEED_PATH,
  BLOG_TITLE_SUFFIX,
  blogPath,
  findArticle,
  formatArticleDate,
  headingId,
  readingMinutes,
  type BlogArticle,
  type BlogSection,
  type BlogTable,
} from "@/components/site/blogArticles";
import { ArticleListen } from "@/components/site/ArticleListen";
import { ArticleShare } from "@/components/site/ArticleShare";
import { ArticleViewCounter } from "@/components/site/ArticleViewCounter";
import {
  BLOG_IMAGE,
  articleUrl,
  getArticleStructuredData,
  toJsonLd,
} from "@/components/site/blogStructuredData";
import { SITE_NAME, contactHref } from "@/components/site/siteContent";
import { publicRoutes } from "@/constants/paths/routes";

type ArticlePageProps = Readonly<{
  params: Promise<{ slug: string }>;
}>;

export const dynamicParams = false;

export function generateStaticParams() {
  return BLOG_ARTICLES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = findArticle(slug);
  if (!article) return {};

  const path = blogPath(article.slug);

  return {
    title: `${article.seoTitle}${BLOG_TITLE_SUFFIX}`,
    description: article.summary,
    keywords: [...article.keywords],
    authors: [{ name: SITE_NAME, url: "/" }],
    alternates: {
      canonical: path,
      types: { "application/rss+xml": BLOG_FEED_PATH },
    },
    openGraph: {
      type: "article",
      url: path,
      siteName: SITE_NAME,
      locale: "pt_BR",
      title: article.title,
      description: article.summary,
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      section: article.category,
      tags: [...article.keywords],
      images: [
        {
          url: BLOG_IMAGE.path,
          width: BLOG_IMAGE.width,
          height: BLOG_IMAGE.height,
          alt: BLOG_IMAGE.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.summary,
      images: [BLOG_IMAGE.path],
    },
  };
}

const ARTICLE_TEXT_ID = "texto-do-guia";

const LINK_CLASS =
  "font-medium text-primary underline decoration-secondary underline-offset-4 transition hover:text-secondary";

function ArticleTable({ table }: Readonly<{ table: BlogTable }>) {
  return (
    // Rolável no celular: a região recebe foco para quem navega pelo teclado.
    <div
      role="region"
      aria-label={table.caption}
      tabIndex={0}
      className="mt-6 overflow-x-auto"
    >
      <table className="w-full min-w-[460px] border-collapse text-left text-[15px] leading-6 text-ink">
        <caption className="pb-3 text-left text-sm text-muted-ink">
          {table.caption}
        </caption>
        <thead>
          <tr>
            {table.head.map((cell) => (
              <th
                key={cell}
                scope="col"
                className="border-b border-secondary py-3 pr-4 align-bottom font-medium"
              >
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.join("|")} className="border-b border-hairline">
              {row.map((cell, index) =>
                index === 0 ? (
                  <th
                    key={`${index}-${cell}`}
                    scope="row"
                    className="py-3 pr-4 align-top font-medium"
                  >
                    {cell}
                  </th>
                ) : (
                  <td
                    key={`${index}-${cell}`}
                    className="py-3 pr-4 align-top text-muted-ink"
                  >
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ArticleSection({ section }: Readonly<{ section: BlogSection }>) {
  const id = headingId(section.heading);
  const guide = section.see ? findArticle(section.see) : undefined;

  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-8">
      <h2 id={`${id}-titulo`} className="text-3xl leading-tight font-light">
        {section.heading}
      </h2>
      <div className="mt-5 space-y-5 text-[17px] leading-8 text-ink">
        {section.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      {section.table && <ArticleTable table={section.table} />}
      {section.steps && (
        <ol className="mt-6 list-decimal space-y-3 pl-6 text-[16px] leading-7 text-ink marker:font-medium marker:text-secondary">
          {section.steps.map((step) => (
            <li key={step} className="pl-1">
              {step}
            </li>
          ))}
        </ol>
      )}
      {section.bullets && (
        <ul className="mt-6 list-disc space-y-3 pl-6 text-[16px] leading-7 text-ink marker:text-secondary">
          {section.bullets.map((item) => (
            <li key={item} className="pl-1">
              {item}
            </li>
          ))}
        </ul>
      )}
      {section.note && (
        <aside className="mt-6 border-l-2 border-secondary bg-[#f0ece3] px-5 py-4 text-[15px] leading-7 text-ink">
          {section.note}
        </aside>
      )}
      {guide && (
        <p data-listen-skip className="mt-6 text-[15px] leading-7 text-muted-ink">
          Guia completo:{" "}
          <a href={blogPath(guide.slug)} className={LINK_CLASS}>
            {guide.title}
          </a>
        </p>
      )}
    </section>
  );
}

export default async function BlogArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = findArticle(slug);
  if (!article) notFound();

  const index = BLOG_ARTICLES.indexOf(article);
  const previous = BLOG_ARTICLES[index - 1];
  const next = BLOG_ARTICLES[index + 1];
  const related = article.related
    .map(findArticle)
    .filter((item): item is BlogArticle => item !== undefined);
  const shared = {
    url: articleUrl(article.slug),
    title: article.title,
    summary: article.summary,
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: toJsonLd(getArticleStructuredData(article)),
        }}
      />

      <nav
        aria-label="Você está em"
        className="mx-auto flex w-[min(1180px,calc(100%-100px))] items-center gap-3 pt-8 text-sm text-muted-ink max-[760px]:w-[calc(100%-40px)]"
      >
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- "/" no pacote é a página do escritório; ver blog/layout.tsx */}
        <a href="/" className="shrink-0 transition hover:text-primary">
          Início
        </a>
        <span aria-hidden="true" className="text-secondary">
          /
        </span>
        <a href={publicRoutes.blog} className="shrink-0 transition hover:text-primary">
          Blog
        </a>
        <span aria-hidden="true" className="text-secondary">
          /
        </span>
        <span aria-current="page" className="truncate">
          {article.title}
        </span>
      </nav>

      <article className="mx-auto grid w-[min(1180px,calc(100%-100px))] grid-cols-1 gap-12 pb-20 lg:grid-cols-[minmax(0,760px)_minmax(220px,1fr)] max-[760px]:w-[calc(100%-40px)]">
        {/* O texto que o "Ouvir o guia" lê; o bloco da vez ganha `data-reading` e fica marcado. */}
        <div
          id={ARTICLE_TEXT_ID}
          className="min-w-0 **:data-reading:bg-light-secondary **:data-reading:outline-6 **:data-reading:outline-light-secondary"
        >
          <header className="pt-10 max-[760px]:pt-8">
            <p className="text-[13px] font-medium tracking-[2px] text-primary uppercase">
              {article.category}
            </p>
            <h1 className="mt-4 text-[clamp(32px,4.4vw,50px)] leading-[1.12] font-semibold tracking-[-0.02em]">
              {article.title}
            </h1>
            <p className="mt-4 max-w-3xl text-[18px] leading-8 text-muted-ink">
              {article.summary}
            </p>
            <p
              data-listen-skip
              className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-hairline pb-5 text-sm text-muted-ink"
            >
              <span>
                Por{" "}
                <a href={publicRoutes.about} className={LINK_CLASS}>
                  {SITE_NAME}
                </a>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Atualizado em{" "}
                <time dateTime={article.updatedAt}>
                  {formatArticleDate(article.updatedAt)}
                </time>
              </span>
              <span aria-hidden="true">·</span>
              <span>{readingMinutes(article)} min de leitura</span>
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
              <ArticleListen targetId={ARTICLE_TEXT_ID} />
              <ArticleShare page={shared} />
            </div>
            <ArticleViewCounter slug={article.slug} />
          </header>

          <section
            aria-labelledby="resposta-rapida"
            className="mt-8 border-l-2 border-secondary bg-[#f0ece3] px-6 py-5"
          >
            <h2
              id="resposta-rapida"
              className="text-[13px] font-medium tracking-[1.5px] text-primary uppercase"
            >
              Resposta rápida
            </h2>
            <p className="mt-3 text-[17px] leading-8 text-ink">
              {article.answer}
            </p>
          </section>

          <div className="mt-8 space-y-5 text-[17px] leading-8 text-ink">
            {article.introduction.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <nav
            aria-labelledby="neste-artigo"
            className="mt-10 border-l-2 border-secondary bg-[#f0ece3] px-6 py-6"
          >
            <h2 id="neste-artigo" className="text-lg font-medium">
              Neste artigo
            </h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-[15px] leading-6 text-muted-ink marker:text-secondary">
              {article.sections.map(({ heading }) => (
                <li key={heading}>
                  <a href={`#${headingId(heading)}`} className="transition hover:text-primary">
                    {heading}
                  </a>
                </li>
              ))}
              <li>
                <a href="#perguntas-frequentes" className="transition hover:text-primary">
                  Perguntas frequentes
                </a>
              </li>
              <li>
                <a href="#fontes" className="transition hover:text-primary">
                  Fontes oficiais
                </a>
              </li>
            </ol>
          </nav>

          <figure className="mt-10">
            <div className="relative aspect-[15/8] overflow-hidden bg-midnight">
              <Image
                src={BLOG_IMAGE.path}
                alt={BLOG_IMAGE.alt}
                fill
                sizes="(max-width: 760px) 100vw, 760px"
                className="object-cover"
              />
            </div>
          </figure>

          <div className="mt-12 space-y-14">
            {article.sections.map((section) => (
              <ArticleSection key={section.heading} section={section} />
            ))}
          </div>

          <section aria-labelledby="em-resumo" className="mt-14 border-t border-hairline pt-8">
            <h2 id="em-resumo" className="text-3xl leading-tight font-light">
              Em resumo
            </h2>
            <p className="mt-5 text-[17px] leading-8 text-ink">
              {article.conclusion}
            </p>
          </section>

          <section
            id="perguntas-frequentes"
            aria-labelledby="perguntas-frequentes-titulo"
            className="mt-14 scroll-mt-8 border-t border-hairline pt-8"
          >
            <h2
              id="perguntas-frequentes-titulo"
              className="text-3xl leading-tight font-light"
            >
              Perguntas frequentes
            </h2>
            <div className="mt-6 divide-y divide-hairline">
              {article.questions.map(({ question, answer }) => (
                <div key={question} className="py-5">
                  <h3 className="text-lg font-medium">{question}</h3>
                  <p className="mt-2 leading-7 text-muted-ink">{answer}</p>
                </div>
              ))}
            </div>
          </section>

          <section
            id="fontes"
            data-listen-skip
            aria-labelledby="fontes-titulo"
            className="mt-14 scroll-mt-8 border-t border-hairline pt-8"
          >
            <h2 id="fontes-titulo" className="text-3xl leading-tight font-light">
              Fontes oficiais
            </h2>
            <ul className="mt-5 list-disc space-y-3 pl-6 text-[15px] leading-7 marker:text-secondary">
              {article.sources.map(({ label, url }) => (
                <li key={label} className="pl-1">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={LINK_CLASS}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm leading-6 text-muted-ink">
              Publicado em{" "}
              <time dateTime={article.publishedAt}>
                {formatArticleDate(article.publishedAt)}
              </time>
              . As regras foram conferidas na data da última atualização. Este
              conteúdo é informativo e não substitui a análise individual de
              documentos e das regras aplicáveis ao seu caso.
            </p>
          </section>

          <div className="mt-12">
            <ArticleShare page={shared} label="Achou útil? Compartilhe este guia" />
          </div>

          <nav
            aria-label="Navegação entre artigos"
            className="mt-8 grid gap-4 border-y border-hairline py-5 sm:grid-cols-2"
          >
            {previous && (
              <a
                href={blogPath(previous.slug)}
                className="flex flex-col gap-2 py-2 transition hover:text-secondary"
              >
                <span className="text-xs font-medium tracking-[1px] text-muted-ink uppercase">
                  <span aria-hidden="true">←</span> Guia anterior
                </span>
                <span className="text-[15px] leading-6 font-medium">
                  {previous.title}
                </span>
              </a>
            )}
            {next && (
              <a
                href={blogPath(next.slug)}
                className="flex flex-col items-start gap-2 py-2 transition hover:text-secondary sm:col-start-2 sm:items-end sm:text-right"
              >
                <span className="text-xs font-medium tracking-[1px] text-muted-ink uppercase">
                  Próximo guia <span aria-hidden="true">→</span>
                </span>
                <span className="text-[15px] leading-6 font-medium">
                  {next.title}
                </span>
              </a>
            )}
          </nav>
        </div>

        <aside className="self-start border-t border-hairline pt-6 lg:sticky lg:top-8 lg:border-t-0 lg:pt-12">
          <h2 className="text-lg font-semibold">Leia também</h2>
          <ul className="mt-4 divide-y divide-hairline">
            {related.map((item) => (
              <li key={item.slug} className="py-4 first:pt-0">
                <p className="text-[11px] font-medium tracking-[1px] text-muted-ink uppercase">
                  {item.category}
                </p>
                <a
                  href={blogPath(item.slug)}
                  className="mt-2 block text-[16px] leading-6 font-medium transition hover:text-secondary"
                >
                  {item.title}
                </a>
              </li>
            ))}
          </ul>
          <a
            href={publicRoutes.blog}
            className={`mt-6 inline-block text-sm ${LINK_CLASS}`}
          >
            Todos os guias
          </a>
        </aside>
      </article>

      <aside className="bg-midnight text-white">
        <div className="mx-auto flex w-[min(1180px,calc(100%-100px))] flex-col items-start justify-between gap-8 py-14 md:flex-row md:items-center max-[760px]:w-[calc(100%-40px)]">
          <div>
            <p className="text-[13px] font-medium tracking-[2px] text-gold-light uppercase">
              Próximo passo
            </p>
            <h2 className="mt-3 max-w-2xl text-3xl leading-tight font-light">
              Cada história previdenciária merece atenção individual.
            </h2>
          </div>
          <a
            href={contactHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 shrink-0 items-center gap-4 bg-secondary px-5 text-sm font-medium text-white transition hover:-translate-y-0.5"
          >
            Conversar com a equipe <span aria-hidden="true">↗</span>
          </a>
        </div>
      </aside>
    </main>
  );
}
