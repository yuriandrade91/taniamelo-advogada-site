import type { Metadata } from "next";
import {
  BLOG_ARTICLES,
  BLOG_CATEGORIES,
  BLOG_FEED_PATH,
  BLOG_TITLE_SUFFIX,
  blogPath,
  formatArticleDate,
  headingId,
  readingMinutes,
  type BlogArticle,
} from "@/components/site/blogArticles";
import blogViews from "@/components/site/blog/cmsViews.json";
import {
  articleBadge,
  byRecency,
  mostRead,
  type ArticleBadge,
} from "@/components/site/blogIndex";
import {
  BLOG_IMAGE,
  getBlogStructuredData,
  toJsonLd,
} from "@/components/site/blogStructuredData";
import { SITE_NAME, contactHref } from "@/components/site/siteContent";
import { publicRoutes } from "@/constants/paths/routes";

const HEADLINE = "Guias de direito previdenciário e INSS";

const DESCRIPTION =
  "Guias sobre aposentadorias, regras de transição, CNIS, perícia, auxílio-acidente e recursos ao INSS, com requisitos atualizados e fontes oficiais.";

/** O dia do build: é contra ele que os selos "Novo" e "Atualizado" são contados. */
const TODAY = new Date().toISOString().slice(0, 10);

/** Quantos guias entram em "Novidades" e em "Mais lidos". */
const LATEST_COUNT = 4;
const MOST_READ_COUNT = 5;

const SECTION_CLASS =
  "mx-auto w-[min(1400px,calc(100%-100px))] scroll-mt-8 py-16 max-[760px]:w-[calc(100%-40px)] max-[760px]:py-12";

function Badge({ badge }: Readonly<{ badge: ArticleBadge }>) {
  return (
    <span className="mb-3 inline-block rounded-full border border-secondary px-3 py-0.5 text-xs font-medium tracking-[1px] text-secondary uppercase">
      {badge}
    </span>
  );
}

function ArticleCard({ article }: Readonly<{ article: BlogArticle }>) {
  const badge = articleBadge(article, TODAY);

  return (
    <article className="border-t border-hairline py-8">
      {badge && <Badge badge={badge} />}
      <h3 className="text-2xl leading-snug font-light">
        <a href={blogPath(article.slug)} className="transition hover:text-secondary">
          {article.title}
        </a>
      </h3>
      <p className="mt-3 leading-7 text-muted-ink">{article.summary}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-sm text-muted-ink">
          {readingMinutes(article)} min de leitura · Atualizado em{" "}
          <time dateTime={article.updatedAt}>{formatArticleDate(article.updatedAt)}</time>
        </p>
        {/* O título do guia vai junto para o leitor de tela: "Ler o guia" sozinho não diz qual. */}
        <a
          href={blogPath(article.slug)}
          className="group inline-flex items-center gap-2 text-sm font-medium text-primary transition hover:text-secondary"
        >
          Ler o guia
          <span className="sr-only">: {article.title}</span>
          <span
            aria-hidden="true"
            className="text-secondary transition-transform group-hover:translate-x-1"
          >
            →
          </span>
        </a>
      </div>
    </article>
  );
}

const images = [
  {
    url: BLOG_IMAGE.path,
    width: BLOG_IMAGE.width,
    height: BLOG_IMAGE.height,
    alt: BLOG_IMAGE.alt,
  },
];

export const metadata: Metadata = {
  title: `Blog de direito previdenciário e INSS${BLOG_TITLE_SUFFIX}`,
  description: DESCRIPTION,
  alternates: {
    canonical: publicRoutes.blog,
    types: { "application/rss+xml": BLOG_FEED_PATH },
  },
  openGraph: {
    type: "website",
    url: publicRoutes.blog,
    siteName: SITE_NAME,
    locale: "pt_BR",
    title: HEADLINE,
    description: DESCRIPTION,
    images,
  },
  twitter: {
    card: "summary_large_image",
    title: HEADLINE,
    description: DESCRIPTION,
    images: [BLOG_IMAGE.path],
  },
};

export default function BlogPage() {
  const mostReadArticles = mostRead(BLOG_ARTICLES, blogViews as Record<string, number>, MOST_READ_COUNT);

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: toJsonLd(getBlogStructuredData(DESCRIPTION)),
        }}
      />

      <section className="bg-midnight text-white">
        <div className="mx-auto w-[min(1400px,calc(100%-100px))] py-20 max-[760px]:w-[calc(100%-40px)] max-[760px]:py-14">
          <nav aria-label="Você está em" className="mb-12 text-sm text-white/75">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- "/" no pacote é a página do escritório; ver blog/layout.tsx */}
            <a href="/" className="transition hover:text-white">
              Início
            </a>
            <span className="mx-3 text-gold-light" aria-hidden="true">
              /
            </span>
            <span aria-current="page">Blog</span>
          </nav>
          <p className="text-[13px] font-medium tracking-[2px] text-gold-light uppercase">
            Blog
          </p>
          <h1 className="mt-5 max-w-4xl text-[clamp(40px,6.5vw,80px)] leading-[1.05] font-light">
            {HEADLINE}
          </h1>
          <p className="mt-7 max-w-2xl text-lg leading-8 text-white/80">
            {BLOG_ARTICLES.length} guias com os requisitos de cada benefício,
            passo a passo e fontes oficiais, para você entender o seu caso antes
            de pedir.
          </p>
          <nav aria-label="Assuntos" className="mt-10 flex flex-wrap gap-3">
            {BLOG_CATEGORIES.map(({ name }) => (
              <a
                key={name}
                href={`#${headingId(name)}`}
                className="rounded-full border border-white/30 px-4 py-2 text-sm text-white transition hover:border-gold-light hover:text-gold-light"
              >
                {name}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <div className="mx-auto grid w-[min(1400px,calc(100%-100px))] gap-x-16 py-16 max-[760px]:w-[calc(100%-40px)] max-[760px]:py-12 lg:grid-cols-[2fr_1fr]">
        <section aria-labelledby="novidades-titulo">
          <h2
            id="novidades-titulo"
            className="text-[clamp(30px,4vw,44px)] leading-tight font-light"
          >
            Novidades
          </h2>
          <p className="mt-3 max-w-2xl leading-7 text-muted-ink">
            Os guias publicados ou atualizados por último.
          </p>
          <div className="mt-8 grid gap-x-12 md:grid-cols-2">
            {byRecency(BLOG_ARTICLES)
              .slice(0, LATEST_COUNT)
              .map((article) => (
                <ArticleCard key={article.slug} article={article} />
              ))}
          </div>
        </section>
        {mostReadArticles.length > 0 && (
          <section aria-labelledby="mais-lidos-titulo" className="max-lg:mt-8">
            <h2
              id="mais-lidos-titulo"
              className="text-[clamp(30px,4vw,44px)] leading-tight font-light"
            >
              Mais lidos
            </h2>
            <ol className="mt-8 border-t border-hairline">
              {mostReadArticles.map((article, index) => (
                <li key={article.slug} className="flex gap-5 border-b border-hairline py-5">
                  <span aria-hidden="true" className="text-3xl leading-none font-light text-secondary">
                    {index + 1}
                  </span>
                  <a
                    href={blogPath(article.slug)}
                    className="text-lg leading-snug transition hover:text-secondary"
                  >
                    {article.title}
                  </a>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      {BLOG_CATEGORIES.map(({ name, description }) => {
        const id = headingId(name);

        return (
          <section key={name} id={id} aria-labelledby={`${id}-titulo`} className={SECTION_CLASS}>
            <h2
              id={`${id}-titulo`}
              className="text-[clamp(30px,4vw,44px)] leading-tight font-light"
            >
              {name}
            </h2>
            {description && (
              <p className="mt-3 max-w-2xl leading-7 text-muted-ink">{description}</p>
            )}
            <div className="mt-8 grid gap-x-12 md:grid-cols-2">
              {byRecency(BLOG_ARTICLES.filter((article) => article.category === name)).map(
                (article) => (
                  <ArticleCard key={article.slug} article={article} />
                ),
              )}
            </div>
          </section>
        );
      })}

      <aside className="bg-[#f0ece3]">
        <div className="mx-auto flex w-[min(1400px,calc(100%-100px))] flex-col items-start justify-between gap-8 py-16 md:flex-row md:items-center max-[760px]:w-[calc(100%-40px)]">
          <div>
            <p className="text-[13px] font-medium tracking-[2px] text-primary uppercase">
              Informação geral
            </p>
            <h2 className="mt-3 max-w-2xl text-3xl leading-tight font-light">
              Cada trajetória previdenciária merece uma análise própria.
            </h2>
            <p className="mt-4 max-w-2xl leading-7 text-muted-ink">
              Os guias deste blog são educativos e não substituem a análise
              individual de documentos e das regras aplicáveis ao seu caso.
            </p>
          </div>
          <a
            href={contactHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 shrink-0 items-center gap-4 bg-primary px-5 text-sm font-medium text-white transition hover:-translate-y-0.5"
          >
            Conversar com a equipe <span aria-hidden="true">↗</span>
          </a>
        </div>
      </aside>
    </main>
  );
}
