import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import App from "./App";
import PageMetadata from "./components/SEO";
import { pagePaths, SITE_URL } from "./constants/seoData";

const output = "dist";
const template = await readFile(join(output, "index.html"), "utf8");

for (const [page, path] of Object.entries(pagePaths)) {
  const pageDirectory = join(output, path);
  await mkdir(pageDirectory, { recursive: true });

  const head = renderToStaticMarkup(<PageMetadata page={page} />)
    .replace(/<(title|meta|link|script)(?=[\s>])/g, "<$1 data-prerender-head");
  const body = renderToStaticMarkup(<App initialPage={page} prerender />);
  const html = template
    .replace("<!-- page-metadata -->", () => head)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
  await writeFile(join(pageDirectory, "index.html"), html);
}

const escapeXml = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const sitemapUrls = Object.values(pagePaths).map((path) => `  <url><loc>${escapeXml(SITE_URL + path)}</loc></url>`);
await writeFile(join(output, "sitemap.xml"), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapUrls,
  "</urlset>",
  "",
].join("\n"));
await writeFile(join(output, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
