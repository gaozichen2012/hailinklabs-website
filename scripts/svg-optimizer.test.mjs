import { test } from 'node:test';
import assert from 'node:assert/strict';
import { optimize } from 'svgo';

// Exercise the selector adapter used by Astro's SVGO dependency while
// package.json pins its selector packages to patched versions.
test('SVG optimization applies styles to the intended elements only', () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">
    <style>
      g > rect.box[width="20"] { fill: #ff0000 }
      g > rect.box + rect { fill: #00ff00 }
    </style>
    <g>
      <rect class="box" width="20" height="20"/>
      <rect x="20" width="20" height="20"/>
    </g>
    <rect y="20" width="20" height="20"/>
  </svg>`;
  const { data } = optimize(svg, { plugins: ['inlineStyles'] });
  const rects = data.match(/<rect\b[^>]+>/g);
  assert.equal(rects.length, 3);
  assert.match(rects[0], /fill:#ff0000/);
  assert.match(rects[1], /fill:#00ff00/);
  assert.doesNotMatch(rects[2], /fill/);
});
