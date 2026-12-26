import type { APIRoute } from 'astro';
import { routes, site } from '../data/site';
import { isAlias } from '../data/route-policy';
import { lastModified } from '../data/freshness';
import review from '../data/privacy-review.json';
import { watchVideo } from '../data/seo';
import { copy } from '../data/products';

const escapeXml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function videoEntry(path: string) {
  const watch = watchVideo(path);
  if (!watch) return '';
  const locale = path.startsWith('/zh/') ? 'zh-CN' : 'en';
  const fields = {
    thumbnail_loc: new URL(watch.poster, site.url).href,
    title: copy(watch.title, locale),
    description: copy(watch.description, locale),
    content_loc: new URL(watch.video, site.url).href,
    // The sitemap takes whole seconds. Keep the exact PT38.3S in VideoObject.
    duration: String(Math.round(watch.segments[watch.segments.length - 1].end)),
    publication_date: watch.publishedAt,
  };
  return (
    '<video:video>' +
    Object.entries(fields)
      .map(([key, value]) => `<video:${key}>${escapeXml(value)}</video:${key}>`)
      .join('') +
    '</video:video>'
  );
}
export const GET: APIRoute = () =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">${routes
      .filter(
        (path) =>
          !isAlias(path) && (review.approved || !path.endsWith('/privacy')),
      )
      .map(
        (path) =>
          `<url><loc>${new URL(path, site.url).href}</loc><lastmod>${lastModified(path)}</lastmod>${videoEntry(path)}</url>`,
      )
      .join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
