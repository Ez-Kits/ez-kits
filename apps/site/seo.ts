/** What search engines and social apps read: tags, structured data, images. */
import type { HeadConfig } from "void";
import { ownName, siteDescription, siteUrl } from "./site.ts";

/** One share image. The build draws it as /og/<name>.jpg. */
export interface Card {
  name: string;
  /** Beside the logo, on pages that belong to a library. */
  library?: string;
  title: string;
  text: string;
  button: string;
}

interface SeoLibrary {
  slug: string;
  name: string;
  description: string;
  headline: string;
  repository: string;
  package: string;
}

const organization = {
  "@type": "Organization",
  "@id": `${siteUrl}/#organization`,
  name: "Ez Kits",
  url: siteUrl,
  logo: `${siteUrl}/logo.png`,
  sameAs: ["https://github.com/Ez-Kits"],
};
const website = {
  "@type": "WebSite",
  "@id": `${siteUrl}/#website`,
  name: "Ez Kits",
  url: siteUrl,
  description: siteDescription,
  inLanguage: "en",
  publisher: { "@id": organization["@id"] },
};

function build(
  path: string,
  page: { title: string; description: string; type: "website" | "article" },
  card: Card,
  graph: object[],
): HeadConfig {
  const url = siteUrl + (path === "/" ? "/" : path);
  const image = `${siteUrl}/og/${card.name}.jpg`;
  return {
    meta: [
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:site_name", content: "Ez Kits" },
      { property: "og:locale", content: "en_US" },
      { property: "og:type", content: page.type },
      { property: "og:url", content: url },
      { property: "og:title", content: page.title },
      { property: "og:description", content: page.description },
      { property: "og:image", content: image },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: `${card.title}. ${card.text}` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: page.title },
      { name: "twitter:description", content: page.description },
      { name: "twitter:image", content: image },
    ],
    link: [{ rel: "canonical", href: url }],
    script: [
      {
        type: "application/ld+json",
        // "<" could end the script element early.
        innerHTML: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": graph,
        }).replaceAll("<", "\\u003c"),
      },
    ],
  };
}

const breadcrumbs = (url: string, items: [string, string][]) => ({
  "@type": "BreadcrumbList",
  "@id": `${url}#breadcrumbs`,
  itemListElement: items.map(([name, item], index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item,
  })),
});

export const siteTitle = "Ez Kits: small libraries for building web apps";

export function siteSeo() {
  const card: Card = {
    name: "home",
    title: "Ez Kits",
    text: siteDescription,
    button: "See the libraries",
  };
  const page = {
    title: siteTitle,
    description: siteDescription,
    type: "website",
  } as const;
  return { card, head: build("/", page, card, [website, organization]) };
}

const source = (library: SeoLibrary) => ({
  "@type": "SoftwareSourceCode",
  "@id": `${siteUrl}/${library.slug}#library`,
  name: ownName(library.name),
  description: library.description,
  url: `${siteUrl}/${library.slug}`,
  codeRepository: library.repository,
  programmingLanguage: "TypeScript",
  license: "https://opensource.org/license/mit",
  author: { "@id": organization["@id"] },
});

export const libraryTitle = (library: SeoLibrary) =>
  `${ownName(library.name)}: ${library.headline}`;

export function librarySeo(library: SeoLibrary) {
  const name = ownName(library.name);
  const path = `/${library.slug}`;
  const url = siteUrl + path;
  const card: Card = {
    name: library.slug,
    title: name,
    text: library.description,
    button: "Get started",
  };
  const page = {
    title: libraryTitle(library),
    description: library.description,
    type: "website",
  } as const;
  const head = build(path, page, card, [
    {
      "@type": "WebPage",
      "@id": url,
      url,
      name: page.title,
      description: page.description,
      inLanguage: "en",
      isPartOf: { "@id": website["@id"] },
      about: { "@id": `${url}#library` },
      mainEntity: { "@id": `${url}#library` },
      breadcrumb: { "@id": `${url}#breadcrumbs` },
    },
    source(library),
    breadcrumbs(url, [
      ["Ez Kits", `${siteUrl}/`],
      [name, url],
    ]),
    website,
    organization,
  ]);
  return { card, head };
}

export function docsSeo(
  library: SeoLibrary,
  /** Named only when the library has docs for more than one. */
  framework: string | undefined,
  page: { path: string; title: string; description: string },
) {
  const name = ownName(library.name);
  const url = siteUrl + page.path;
  const home = `${siteUrl}/${library.slug}`;
  const card: Card = {
    name: page.path.slice(1),
    library: framework ? `${name} for ${framework}` : name,
    title: page.title,
    text: page.description,
    button: "Read the docs",
  };
  const title = `${page.title} | ${name}`;
  const head: HeadConfig = {
    titleTemplate: `%s | ${name}`,
    ...build(
      page.path,
      { title, description: page.description, type: "article" },
      card,
      [
        {
          "@type": "TechArticle",
          "@id": url,
          url,
          mainEntityOfPage: url,
          headline: page.title,
          description: page.description,
          image: `${siteUrl}/og/${card.name}.jpg`,
          inLanguage: "en",
          isPartOf: { "@id": website["@id"] },
          about: { "@id": `${home}#library` },
          author: { "@id": organization["@id"] },
          publisher: { "@id": organization["@id"] },
          breadcrumb: { "@id": `${url}#breadcrumbs` },
        },
        source(library),
        breadcrumbs(url, [
          ["Ez Kits", `${siteUrl}/`],
          [name, home],
          [page.title, url],
        ]),
        website,
        organization,
      ],
    ),
  };
  return { card, head };
}
