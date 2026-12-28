import {
  CONTACT_URL,
  PRODUCTS,
  SITE_DESCRIPTION,
  SITE_LEGAL_NAME,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
} from "@/lib/site";

export type JsonLdNode = Record<string, unknown>;

export type JsonLdGraph = {
  "@context": "https://schema.org";
  "@graph": JsonLdNode[];
};

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const PRAXIS_APP_ID = `${SITE_URL}/praxis#software`;
const LOGOS_APP_ID = `${SITE_URL}/logos#software`;

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

export function buildOrganizationNode(): JsonLdNode {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    alternateName: SITE_LEGAL_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/icon.png"),
      width: 192,
      height: 192,
    },
    description: SITE_DESCRIPTION,
    sameAs: [CONTACT_URL],
    knowsAbout: [
      "Aerospace data acquisition",
      "Mission control software",
      "Live telemetry streaming",
      "Propulsion hot-fire testing",
      "Flight test instrumentation",
      "Aerospace operations and procedures",
    ],
  };
}

export function buildWebsiteNode(): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    alternateName: SITE_LEGAL_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    publisher: { "@id": ORG_ID },
  };
}

export function buildPraxisSoftwareNode(): JsonLdNode {
  const praxis = PRODUCTS.praxis;
  return {
    "@type": "SoftwareApplication",
    "@id": PRAXIS_APP_ID,
    name: `Atalase ${praxis.title}`,
    alternateName: praxis.title,
    url: absoluteUrl(praxis.href),
    image: absoluteUrl("/praxis/opengraph-image.png"),
    description: praxis.summary,
    applicationCategory: "DeveloperApplication",
    applicationSubCategory: "Aerospace Telemetry and Data Acquisition",
    operatingSystem: "Web, Linux, macOS, Windows",
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    publisher: { "@id": ORG_ID },
    creator: { "@id": ORG_ID },
  };
}

export function buildLogosSoftwareNode(): JsonLdNode {
  const logos = PRODUCTS.logos;
  return {
    "@type": "SoftwareApplication",
    "@id": LOGOS_APP_ID,
    name: `Atalase ${logos.title}`,
    alternateName: logos.title,
    url: absoluteUrl(logos.href),
    image: absoluteUrl("/logos/opengraph-image.png"),
    description: logos.summary,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Aerospace Operations and Procedure Management",
    operatingSystem: "Web",
    publisher: { "@id": ORG_ID },
    creator: { "@id": ORG_ID },
  };
}

export function buildBreadcrumbNode(
  items: ReadonlyArray<{ readonly name: string; readonly path: string }>,
): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildHomeJsonLd(): JsonLdGraph {
  return {
    "@context": "https://schema.org",
    "@graph": [
      buildOrganizationNode(),
      buildWebsiteNode(),
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: `${SITE_NAME} | ${SITE_TAGLINE}`,
        description: SITE_DESCRIPTION,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": ORG_ID },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: absoluteUrl("/opengraph-image.png"),
          width: 1200,
          height: 630,
        },
        mainEntity: [{ "@id": PRAXIS_APP_ID }, { "@id": LOGOS_APP_ID }],
      },
      buildPraxisSoftwareNode(),
      buildLogosSoftwareNode(),
    ],
  };
}

export function buildPraxisJsonLd(): JsonLdGraph {
  const praxis = PRODUCTS.praxis;
  return {
    "@context": "https://schema.org",
    "@graph": [
      buildOrganizationNode(),
      buildWebsiteNode(),
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/praxis#webpage`,
        url: absoluteUrl(praxis.href),
        name: praxis.seoTitle,
        description: praxis.seoDescription,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": PRAXIS_APP_ID },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: absoluteUrl("/praxis/opengraph-image.png"),
          width: 1200,
          height: 630,
        },
      },
      buildPraxisSoftwareNode(),
      buildBreadcrumbNode([
        { name: SITE_NAME, path: "/" },
        { name: praxis.title, path: praxis.href },
      ]),
    ],
  };
}

export function buildDocsJsonLd(title: string, description: string, path: string): JsonLdGraph {
  return {
    "@context": "https://schema.org",
    "@graph": [
      buildOrganizationNode(),
      buildWebsiteNode(),
      {
        "@type": "TechArticle",
        "@id": `${absoluteUrl(path)}#article`,
        url: absoluteUrl(path),
        headline: title,
        description,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PRAXIS_APP_ID },
        publisher: { "@id": ORG_ID },
      },
      buildPraxisSoftwareNode(),
      buildBreadcrumbNode([
        { name: SITE_NAME, path: "/" },
        { name: title, path },
      ]),
    ],
  };
}

export function buildLogosJsonLd(): JsonLdGraph {
  const logos = PRODUCTS.logos;
  return {
    "@context": "https://schema.org",
    "@graph": [
      buildOrganizationNode(),
      buildWebsiteNode(),
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/logos#webpage`,
        url: absoluteUrl(logos.href),
        name: logos.seoTitle,
        description: logos.seoDescription,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": LOGOS_APP_ID },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: absoluteUrl("/logos/opengraph-image.png"),
          width: 1200,
          height: 630,
        },
      },
      buildLogosSoftwareNode(),
      buildBreadcrumbNode([
        { name: SITE_NAME, path: "/" },
        { name: logos.title, path: logos.href },
      ]),
    ],
  };
}
