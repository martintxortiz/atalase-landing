export const SITE_URL = "https://atalase.tech";
export const SITE_NAME = "Atalase";
export const SITE_LEGAL_NAME = "Atalase Labs";
export const SITE_TAGLINE = "Aerospace software and data acquisition";
export const SITE_DESCRIPTION =
  "Atalase builds open-source aerospace software. Praxis and Logos are in development, and we are looking for partners to build Praxis first.";

export const PRAXIS_URL = "/praxis";
export const LOGOS_URL = "/logos";
export const CONTACT_URL = "https://github.com/martintxortiz";
export const DOCS_URL = "/docs";
export const LOGIN_URL = "/login";

// Fixed ISO date keeps static prerendering deterministic.
export const SITE_LAST_MODIFIED = "2026-12-20T00:00:00.000Z";

export const SITE_KEYWORDS = [
  "Atalase",
  "Atalase Labs",
  "Atalase software",
  "Atalase data",
  "Atalase aerospace",
  "Atalase Praxis",
  "Atalase Logos",
  "Praxis telemetry",
  "Logos aerospace operations",
  "open-source mission control software",
  "aerospace software",
  "aerospace data acquisition",
  "live telemetry streaming",
  "flight test telemetry",
  "hot-fire test stand software",
  "propulsion test data acquisition",
  "WebSocket telemetry ingestion",
  "time-series telemetry playback",
  "aerospace procedure management",
  "mission readiness tracking",
  "hardware-in-the-loop data acquisition",
  "ground station software",
] as const;

export type ProductConfig = {
  readonly title: string;
  readonly href: string;
  readonly av1Video?: string;
  readonly video: string;
  readonly poster: string;
  readonly summary: string;
  readonly seoTitle: string;
  readonly seoDescription: string;
  readonly keywords: readonly string[];
};

export const PRODUCTS = {
  praxis: {
    title: "Praxis",
    href: PRAXIS_URL,
    video: "/media/praxis-mobius.webm",
    poster: "/media/praxis-mobius.webp",
    summary:
      "A modern, clean and safe mission-critical terminal for your tests and operations.",
    seoTitle: "Praxis | Aerospace data acquisition and telemetry | Atalase",
    seoDescription:
      "A modern, clean and safe mission-critical terminal for your tests and operations. It is in development.",
    keywords: [
      "Praxis",
      "open-source data acquisition",
      "aerospace telemetry software",
      "WebSocket telemetry",
      "live mission control dashboard",
      "test stand telemetry",
      "flight test data recording",
      "time-range telemetry playback",
    ],
  },
  logos: {
    title: "Logos",
    href: LOGOS_URL,
    video: "/media/logos-knot.webm",
    poster: "/media/logos-knot.webp",
    summary:
      "Logos will keep track of the procedures and approvals around each test.",
    seoTitle: "Logos | Aerospace operations and mission readiness | Atalase",
    seoDescription:
      "Logos will keep track of the procedures and approvals around each test. It is in development.",
    keywords: [
      "Logos",
      "aerospace operations software",
      "test procedure management",
      "requirements traceability",
      "multi-site qualification campaigns",
      "mission readiness tracking",
      "flight release approvals",
      "aerospace logistics software",
    ],
  },
} satisfies Record<string, ProductConfig>;

export type ProductName = keyof typeof PRODUCTS;
