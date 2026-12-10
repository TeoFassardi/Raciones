import assert from 'node:assert/strict';
import test from 'node:test';
import { kilogramsToGrams, progress } from '../lib/donations.ts';

test('confirmed donations cover the original target, including after receipt', () => {
  const first = { quantity_grams: 6000, received_at: null };
  const second = { quantity_grams: 4000, received_at: null };
  assert.deepEqual(progress(10000, []), { committed: 0, remaining: 10000, received: 0 });
  assert.deepEqual(progress(10000, [first]), { committed: 6000, remaining: 4000, received: 0 });
  assert.deepEqual(progress(10000, [first, second]), { committed: 10000, remaining: 0, received: 0 });
  assert.deepEqual(progress(10000, [{ ...first, received_at: '2026-12-10T19:00:00Z' }, second]), {
    committed: 10000, remaining: 0, received: 6000,
  });
  assert.equal(progress(10000, [first, second, first]).remaining, 0);
});

test('quantities use whole grams and accept Spanish decimal notation', () => {
  assert.equal(kilogramsToGrams('0,125'), 125);
  assert.equal(kilogramsToGrams('10'), 10000);
  for (const value of ['0', '-1', '0.0001', '6 kg', '1e3', '1000000']) {
    assert.equal(kilogramsToGrams(value), null);
  }
});
