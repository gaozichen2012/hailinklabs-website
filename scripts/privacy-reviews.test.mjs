import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkPrivacyReviews } from './privacy-reviews.mjs';
import review from '../src/data/privacy-review.json' with { type: 'json' };

const products = [{ slug: 'samejob' }];
const paths = (slug) => [
  `/products/${slug}/privacy`,
  `/zh/products/${slug}/privacy`,
];
const check = (data, extra = []) =>
  checkPrivacyReviews(data, products, [...paths('samejob'), ...extra]);

test('both languages share one review and historic aliases are excluded', () => {
  assert.equal(check(review, [...paths('songorun'), '/cluemend/privacy']), 2);
  assert.throws(() => check(review, paths('new-app')), /new-app privacy/);
  assert.throws(
    () => check(review, paths('songorun').slice(1)),
    /missing \/products\/songorun/,
  );
  assert.throws(
    () => checkPrivacyReviews(review, products, []),
    /missing \/products\/samejob/,
  );
});

test('every current policy fails closed if its source audit disappears', () => {
  for (const slug of Object.keys(review.productSourceReviews)) {
    const records = { ...review.productSourceReviews };
    delete records[slug];
    assert.throws(
      () => check({ ...review, productSourceReviews: records }, paths(slug)),
      new RegExp(`${slug} privacy source review`),
    );
  }
});

test('incomplete or invalid approvals cannot pass the publication gate', () => {
  const invalid = [
    { remaining: ['pending'] },
    { remaining: '' },
    { reviewedOn: '2026-02-30' },
    { reviewedOn: 'unknown' },
  ];
  for (const fields of [
    ...invalid,
    { approved: 'false' },
    { approved: false },
  ]) {
    assert.throws(() => check({ ...review, ...fields }), /company privacy/);
  }
  for (const fields of [...invalid, { method: 'unreviewed' }]) {
    const samejob = { ...review.productSourceReviews.samejob, ...fields };
    assert.throws(
      () => check({ ...review, productSourceReviews: { samejob } }),
      /samejob privacy/,
    );
  }
});
