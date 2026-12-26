import { catalog, categories, highlights, listings } from './catalog';
import type { Locale } from './i18n';
import { copy, products } from './products';
import { guides, templates, hubs, resourceText } from './resources';
import { site } from './site';
import { gearproofDemo } from './gearproof-demo';
import { calvingpocketDemo } from './calvingpocket-demo';
import { lastModified } from './freshness';
import templateAssets from './template-assets.json' with { type: 'json' };

const absolute = (path: string) => new URL(path, site.url).href;
// Only a dedicated page whose main content is the video belongs in video search.
export const watchVideo = (path: string) =>
  [gearproofDemo, calvingpocketDemo].find(
    (item) => path.replace(/^\/zh\//, '/') === item.path,
  );

const linkedApplications = [
  'gearproof',
  'calvingpocket',
  'samejob',
  'tmproof',
  'pressrecipe',
  'litterround',
  'hybridloop',
];

// Keep page headings intact while giving long search titles a concise variant.
const searchTitles: Record<string, string> = {
  '/templates/repeat-customer-invoice':
    'Free Repeat Customer Invoice — PDF & Excel | Hailink Labs',
  '/products/hybridloop':
    'HybridLoop — Hybrid Workout Timer for iPhone | Hailink Labs',
  '/products/rulesprout': 'RuleSprout: Logic for Kids | Hailink Labs',
  '/guides/estimate-to-invoice-workflow':
    'Estimate-to-Invoice Workflow for Solo Businesses | Hailink Labs',
};
export const searchTitle = (path: string, fallback: string) =>
  searchTitles[path] || fallback;

const searchDescriptions: Record<string, string> = {
  '/templates/puppy-weight-log':
    'Download a free puppy weight log in PDF or CSV. Follow two puppies across two mornings with IDs, dates, weights in grams and handover notes. No sign-up.',
  '/zh/templates/puppy-weight-log':
    '免费下载幼犬体重记录表，提供中文 CSV 和英文 Letter、A4 PDF。对照同窝两只幼犬连续两天的示例，按编号记录时间、体重、单位和交接备注，无需注册。',
  '/templates/time-and-materials-ticket':
    'Print a free time and materials ticket or edit the CSV. Check a $186 example with labor, materials, equipment and sign-off, then see a signed TMProof PDF.',
  '/zh/templates/time-and-materials-ticket':
    '免费工时与材料工单，提供英文 Letter、A4 PDF 和中文 CSV。对照 186 美元示例核对人工、材料、设备和签认范围，还可查看 TMProof 用演示记录生成的签名 PDF。',
  '/products/calvingpocket':
    'Record calf births without herd setup. Save an untagged calf, add its tag later and export CSV or PDF. Offline with active access. No subscription.',
  '/products/gearproof':
    'Track camera kit checkout, partial returns and damaged accessories on one iPhone. Try GearProof free for 7 days, then unlock lifetime access. No subscription.',
  '/products/hybridloop':
    'Turn a race photo into split practice on iPhone. Time runs, stations or full workouts and compare repeat tests with the same setup.',
  '/guides/contractors':
    'Practical guides and free templates for T&M tickets, extra work and tool handovers. Keep job records separate from equipment movements.',
  '/guides/animal-records':
    'Organize puppy observations and calf birth records with clear identities, dates and units. Explore free logs and guides for reliable handovers.',
  '/zh/guides/animal-records':
    '用幼犬体重记录表和犊牛出生记录表整理个体编号、日期、测量单位与缺失值。查看填写示例，免费下载可打印的英文 PDF 或可编辑的中文 CSV，无需注册。',
  '/guides/heat-press':
    'Keep heat press setup and wash-test records tied to materials, equipment and sample IDs. Explore free templates without universal setting claims.',
  '/guides/small-business':
    'Prepare repeat-customer invoices and estimates with clear job details. Explore guides and free templates for solo service businesses.',
  '/guides/workout-timing':
    'Choose a workout timer, try a sample hybrid plan and compare repeat sessions with a free workout log. Guides for For Time, EMOM, AMRAP and intervals.',
};
export const searchDescription = (path: string, fallback: string) =>
  searchDescriptions[path] || fallback;

export function socialImage(englishPath: string, locale: Locale) {
  const demo = watchVideo(englishPath);
  if (demo) {
    return {
      url: absolute(
        '/social/' +
          demo.slug +
          '-demo' +
          (locale === 'en' ? '' : '-zh') +
          '.png',
      ),
      width: 1200,
      height: 630,
      alt:
        copy(demo.title, locale) +
        (locale === 'en'
          ? '. Preview with chapter times and an English-language app screen.'
          : '。含章节时间与英文 App 画面。'),
    };
  }
  const guide = guides.find((item) => englishPath === `/guides/${item.slug}`);
  const sheet = templates.find(
    (item) =>
      englishPath === `/templates/${item.slug}` ||
      item.slug === guide?.template,
  );
  if (sheet) {
    return {
      url: absolute(
        `/social/template-${sheet.slug}${locale === 'en' ? '' : '-zh'}.png`,
      ),
      width: 1200,
      height: 630,
      alt: `${resourceText(sheet.title, locale)} · ${sheet.app === 'samejob' ? 'PDF · CSV · Excel' : 'PDF · CSV'} · ${locale === 'en' ? 'Independent worksheet preview' : '独立工作表预览'}`,
    };
  }
  const product = catalog.find(
    (item) =>
      (guide &&
        linkedApplications.includes(guide.app) &&
        item.slug === guide.app) ||
      englishPath === `/products/${item.slug}` ||
      englishPath.startsWith(`/products/${item.slug}/`) ||
      englishPath === `/${item.slug}` ||
      englishPath.startsWith(`/${item.slug}/`),
  );
  const screenshot = product && ['samejob', 'gearproof'].includes(product.slug);
  // The cards use the product summary. Keep the alternative text in sync
  // with the image and add a sentence ending only when one is missing.
  const caption =
    product &&
    copy(
      linkedApplications.includes(product.slug)
        ? product.summary
        : product.subtitle,
      locale,
    );
  const sentence =
    caption && /[.!?。！？]$/.test(caption)
      ? caption
      : `${caption ?? ''}${locale === 'en' ? '.' : '。'}`;
  return {
    url: absolute(`/social/${product?.slug ?? 'hailink-labs'}.png`),
    width: 1200,
    height: 630,
    alt: product
      ? locale === 'en'
        ? `${product.name} by Hailink Labs — ${sentence}${screenshot ? ' Includes an actual English-language app screenshot.' : ''}`
        : `${product.name}，Hailink Labs 出品 — ${sentence}分享图使用英文${screenshot ? '，含真实 App 界面' : ''}。`
      : locale === 'en'
        ? 'Hailink Labs — Small apps. Real-life value.'
        : 'Hailink Labs — 小应用，真实价值。分享图使用英文。',
  };
}

// JSON-LD is static data, not executable client JavaScript. Keep the existing CSP.
// Escape HTML delimiters so future copy cannot terminate the script element.
export const serializeStructuredData = (value: unknown) =>
  JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

export function structuredData(
  englishPath: string,
  canonical: string,
  locale: Locale,
) {
  const organization = {
    '@type': 'Organization',
    '@id': `${site.url}/#organization`,
    name: site.name,
    legalName: site.legalNameZh,
    alternateName: site.legalName,
    url: site.url,
    logo: absolute('/brand/hailink-symbol.svg?v=1.1'),
    email: site.email,
    ...((englishPath === '/' || englishPath === '/about') && {
      sameAs: [site.appStoreDeveloperUrl],
    }),
  };
  const product = catalog.find(
    (item) => englishPath === `/products/${item.slug}`,
  );
  // Only actual product pages describe a SoftwareApplication. Support/privacy
  // pages must not be mistaken for download pages or given purchase offers.
  const guide = guides.find((g) => englishPath === `/guides/${g.slug}`);
  const template = templates.find(
    (t) => englishPath === `/templates/${t.slug}`,
  );
  const hub = hubs.find((h) => englishPath === `/guides/${h.slug}`);
  const label = (values: readonly string[]) => resourceText(values, locale);
  const prefix = locale === 'en' ? '' : '/zh';
  const crumbs = [{ name: site.name, item: site.url + (prefix || '/') }];
  if (englishPath.startsWith('/products'))
    crumbs.push({
      name: locale === 'en' ? 'Products' : '产品',
      item: site.url + prefix + '/products',
    });
  if (englishPath.startsWith('/guides'))
    crumbs.push({
      name: locale === 'en' ? 'Guides & Resources' : '指南与资源',
      item: site.url + prefix + '/guides',
    });
  if (englishPath.startsWith('/templates'))
    crumbs.push({
      name: locale === 'en' ? 'Free Templates' : '免费模板',
      item: site.url + prefix + '/templates',
    });
  if (guide) {
    const category = hubs.find((h) => h.slug === guide.category)!;
    crumbs.push({
      name: label(category.title),
      item: site.url + prefix + `/guides/${category.slug}`,
    });
  }
  if (product || guide || template || hub)
    crumbs.push({
      name: product?.storeName || label((guide || template || hub)!.title),
      item: canonical,
    });
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    '@id': `${canonical}#breadcrumb`,
    itemListElement: crumbs.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      ...crumb,
    })),
  };
  const demo = watchVideo(englishPath);
  if (demo) {
    const videoId = `${canonical}#video`;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        organization,
        {
          '@type': 'WebPage',
          '@id': canonical,
          url: canonical,
          name: copy(demo.title, locale),
          description: copy(demo.description, locale),
          inLanguage: locale,
          mainEntity: { '@id': videoId },
          datePublished: demo.publishedAt,
          dateModified: lastModified(englishPath),
          publisher: { '@id': organization['@id'] },
        },
        {
          '@type': 'VideoObject',
          '@id': videoId,
          name: copy(demo.title, locale),
          description: copy(demo.description, locale),
          thumbnailUrl: [absolute(demo.poster)],
          contentUrl: absolute(demo.video),
          uploadDate: demo.uploadedAt,
          duration: demo.duration,
          inLanguage: ['en', 'zh-CN'],
          creator: { '@id': organization['@id'] },
          publisher: { '@id': organization['@id'] },
          mainEntityOfPage: canonical,
          about: { '@id': `${site.url}/products/${demo.slug}#software` },
          transcript: demo.segments
            .map(
              (segment) =>
                `${segment.time} ${copy(segment.title, locale)}. ${copy(segment.text, locale)}`,
            )
            .join(' '),
        },
        {
          ...breadcrumb,
          itemListElement: [
            ...breadcrumb.itemListElement,
            {
              '@type': 'ListItem',
              position: 3,
              name: demo.name,
              item: `${site.url}${prefix}/products/${demo.slug}`,
            },
            {
              '@type': 'ListItem',
              position: 4,
              name: copy(demo.title, locale),
              item: canonical,
            },
          ],
        },
      ],
    };
  }
  if (!product) {
    const graph: unknown[] = [organization];
    if (englishPath === '/')
      graph.push({
        '@type': 'WebSite',
        '@id': `${site.url}/#website`,
        name: site.name,
        alternateName: site.legalName,
        url: site.url,
        publisher: { '@id': organization['@id'] },
      });
    else if (
      englishPath !== '/about' &&
      !englishPath.startsWith('/guides') &&
      !englishPath.startsWith('/templates') &&
      englishPath !== '/products'
    )
      return undefined;
    if (crumbs.length > 1) graph.push(breadcrumb);
    if (guide)
      graph.push({
        '@type': 'Article',
        '@id': `${canonical}#article`,
        headline: label(guide.title),
        description: label(guide.description),
        datePublished: guide.publishedAt,
        dateModified: lastModified(new URL(canonical).pathname),
        author: { '@id': organization['@id'] },
        publisher: { '@id': organization['@id'] },
        mainEntityOfPage: canonical,
        inLanguage: locale,
        ...(linkedApplications.includes(guide.app) && {
          about: { '@id': `${site.url}/products/${guide.app}#software` },
        }),
        image: socialImage(englishPath, locale).url,
      });
    if (template)
      graph.push({
        '@type': 'WebPage',
        '@id': canonical,
        name: label(template.title),
        description: label(template.description),
        datePublished: template.publishedAt,
        dateModified: lastModified(new URL(canonical).pathname),
        publisher: { '@id': organization['@id'] },
        inLanguage: locale,
        relatedLink: templateAssets.assets
          .filter(
            ({ file }) =>
              file.startsWith(`/downloads/${template.slug}.`) ||
              file.startsWith(`/downloads/${template.slug}-`),
          )
          .map(({ file }) => absolute(file)),
      });
    return { '@context': 'https://schema.org', '@graph': graph };
  }
  const listing = listings[product.slug];
  const watch = watchVideo(`/products/${product.slug}/demo`);
  const category = categories.find((item) => item.slugs.includes(product.slug));
  const applicationCategory =
    category?.id === 'family'
      ? 'EducationalApplication'
      : category?.id === 'music'
        ? 'MusicApplication'
        : category?.id === 'fitness'
          ? 'SportsApplication'
          : 'BusinessApplication';
  // Mirror only the localized feature bullets that a visitor can read
  // on these six product pages. Leave other listings and experiments intact.
  const detail =
    listings[product.slug] &&
    products.find(
      (item) =>
        item.slug === product.slug &&
        [
          'samejob',
          'tmproof',
          'litterround',
          'calvingpocket',
          'gearproof',
          'hybridloop',
        ].includes(item.slug),
    );
  const application = {
    '@type': 'SoftwareApplication',
    '@id': linkedApplications.includes(product.slug)
      ? `${site.url}/products/${product.slug}#software`
      : `${canonical}#software`,
    name: product.storeName,
    ...(detail && {
      alternateName: detail.name,
      featureList: detail.features.map((feature) => copy(feature, locale)),
    }),
    description: copy(product.description, locale),
    url: canonical,
    applicationCategory,
    operatingSystem: listing ? `iOS ${listing.ios} or later` : 'iOS',
    publisher: { '@id': organization['@id'] },
    image: socialImage(englishPath, locale).url,
    ...(listing && {
      identifier: String(listing.appId),
      softwareVersion: listing.version,
      ...(product.slug === 'hybridloop' && { inLanguage: 'en' }),
      ...(product.slug === 'gearproof' && { inLanguage: 'en' }),
      ...(watch && {
        subjectOf: { '@id': absolute(`${prefix}${watch.path}#video`) },
      }),
      downloadUrl: listing.url,
      sameAs: listing.url,
      offers: {
        '@type': 'Offer',
        name:
          locale === 'en'
            ? 'Free download with in-app purchases'
            : '免费下载，提供 App 内购买',
        price: '0',
        priceCurrency: 'USD',
        url: listing.url,
        description: copy(highlights[product.slug].price, locale),
      },
    }),
  };
  // Do not invent ratings/reviews to satisfy rich-result eligibility. Search
  // engines decide whether to show enhanced results; valid schema is no promise.
  return {
    '@context': 'https://schema.org',
    '@graph': [organization, application, breadcrumb],
  };
}
