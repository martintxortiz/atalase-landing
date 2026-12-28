import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import compression from "compression";
import sirv from "sirv";

const compress = compression();
const notFound = readFileSync("dist/404.html");
const serve = sirv("dist", {
  etag: true,
  // Keep the extensionless icon and Open Graph URLs from the original site working.
  extensions: ["html", "png"],
  setHeaders(res, path) {
    if (path === "/") {
      res.setHeader("Link", [
        "</media/hero-squares.webp>; rel=preload; as=image; fetchpriority=high",
        "</fonts/marcellus.woff2>; rel=preload; as=font; crossorigin",
        "</fonts/geist.woff2>; rel=preload; as=font; crossorigin",
        "</fonts/soft-hits.ttf>; rel=preload; as=font; crossorigin",
      ]);
    }
    if (path.startsWith("/media/") || path.startsWith("/_astro/")) {
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    }
  },
  onNoMatch(req, res) {
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(notFound);
  },
});

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";

const server = createServer((req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  const path = (req.url || "/").split("?")[0];
  if (path === "/healthz") {
    res.writeHead(200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(req.method === "HEAD" ? undefined : "ok\n");
    return;
  }

  const www = req.headers.host?.split(":")[0] === "www.atalase.tech";
  if (www || path === "/logso" || path === "/logso/") {
    const location = www ? "https://atalase.tech" + req.url : "/logos" + req.url.slice(path.length);
    res.writeHead(308, { Location: location });
    res.end();
    return;
  }
  compress(req, res, () => serve(req, res));
});

server.listen(port, host, () => console.log(`Listening on http://${host}:${port}`));

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  });
}
