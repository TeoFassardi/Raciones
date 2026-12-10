import assert from 'node:assert/strict';
import test from 'node:test';
import { demoDonation, demoRequest, sessionStorageKey } from '../lib/demo.ts';

test('demo presets prepare two contributions that cover a fresh order', () => {
  const request = demoRequest('2026-12-11');
  const first = demoDonation('demo-donor-1', request.date);
  const second = demoDonation('demo-donor-2', request.date);
  assert.deepEqual([request.food, request.quantity, request.date], ['Arroz', '10', '2026-12-11']);
  assert.equal(first.draft.quantity, '6');
  assert.equal(second.draft.quantity, '4');
  assert.equal(first.draft.day, request.date);
  assert.notEqual(first.draft.business, second.draft.business);
  assert.match(first.description, /dos bolsas de arroz de 3 kilos/);
});

test('demo merchants use distinct session storage and preserve the existing default', () => {
  const first = sessionStorageKey('https://raciones.supabase.co', 'demo-donor-1');
  assert.notEqual(first, sessionStorageKey('https://raciones.supabase.co', 'demo-donor-2'));
  assert.notEqual(first, sessionStorageKey('https://other.supabase.co', 'demo-donor-1'));
  assert.equal(sessionStorageKey('https://raciones.supabase.co', 'default'), undefined);
});
