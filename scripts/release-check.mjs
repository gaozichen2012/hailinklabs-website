import { catalog } from '../src/data/catalog.ts';
import { routes } from '../src/data/site.ts';
import review from '../src/data/privacy-review.json' with { type: 'json' };
import { checkPrivacyReviews } from './privacy-reviews.mjs';

const count = checkPrivacyReviews(review, catalog, routes);
console.log(
  `Company privacy approval and ${count} product source reviews verified against both languages.`,
);
