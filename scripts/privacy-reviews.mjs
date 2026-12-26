import assert from 'node:assert/strict';

function complete(review) {
  const date = review?.reviewedOn;
  return (
    typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date &&
    Array.isArray(review.remaining) &&
    review.remaining.length === 0
  );
}

// A privacy-only product can exist outside the app catalog. Historic short
// URLs are aliases and do not represent additional product reviews.
export function checkPrivacyReviews(review, products, routes) {
  assert(
    review?.approved === true && complete(review),
    'Release blocked: incomplete company privacy publication review.',
  );
  const paths = new Set(routes);
  const slugs = new Set(products.map(({ slug }) => slug));
  assert(slugs.size, 'Release blocked: empty product catalog.');
  for (const path of paths) {
    const match = /^\/(?:zh\/)?products\/([^/]+)\/privacy$/.exec(path);
    if (match) slugs.add(match[1]);
  }
  for (const slug of slugs) {
    const product = review.productSourceReviews?.[slug];
    assert(
      complete(product) && product.method === 'source-audit',
      `Release blocked: missing or incomplete ${slug} privacy source review.`,
    );
    for (const prefix of ['', '/zh']) {
      const path = `${prefix}/products/${slug}/privacy`;
      assert(paths.has(path), `Release blocked: missing ${path}.`);
    }
  }
  return slugs.size;
}
