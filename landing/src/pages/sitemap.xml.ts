import { absoluteUrl } from "@/lib/seo";
import { DOCS_URL, PRODUCTS, SITE_LAST_MODIFIED, SITE_URL } from "@/lib/site";

const pages = [
  {
    href: "",
    title: "Atalase mission control and aerospace operations overview",
    seoDescription: "Open-source mission control and aerospace operations software from Atalase.",
    poster: "/media/hero-squares.webp",
    video: "/media/hero-squares.webm",
  },
  { ...PRODUCTS.praxis, title: "Praxis live aerospace telemetry and data acquisition" },
  { ...PRODUCTS.logos, title: "Logos aerospace operations and mission readiness" },
];

function escapeXml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function GET() {
  const entries = pages.map(({ href, title, seoDescription, poster, video }) => {
    const images = [href + "/opengraph-image.png", poster];
    if (!href) {
      images.push("/media/01-student-teams-v2.webp", "/media/02-aerospace-startups-v2.webp", "/media/03-hobbyists-makers-v2.webp");
    }
    return `<url>
  <loc>${SITE_URL}${href}</loc>
  ${images.map((image) => `<image:image><image:loc>${absoluteUrl(image)}</image:loc></image:image>`).join("\n  ")}
  <video:video>
    <video:title>${escapeXml(title)}</video:title>
    <video:thumbnail_loc>${absoluteUrl(poster)}</video:thumbnail_loc>
    <video:description>${escapeXml(seoDescription)}</video:description>
    <video:content_loc>${absoluteUrl(video)}</video:content_loc>
    <video:family_friendly>yes</video:family_friendly>
  </video:video>
  <lastmod>${SITE_LAST_MODIFIED}</lastmod>
  <changefreq>weekly</changefreq>
  <priority>${href ? "0.9" : "1"}</priority>
</url>`;
  });

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${entries.join("\n")}
<url>
  <loc>${SITE_URL}${DOCS_URL}</loc>
  <lastmod>2026-12-28T00:00:00.000Z</lastmod>
  <changefreq>weekly</changefreq>
  <priority>0.8</priority>
</url>
</urlset>`, { headers: { "Content-Type": "application/xml" } });
}
