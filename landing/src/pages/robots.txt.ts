import { SITE_URL } from "@/lib/site";

export function GET() {
  return new Response(`User-Agent: *
Allow: /

Host: ${SITE_URL}
Sitemap: ${SITE_URL}/sitemap.xml
`);
}
