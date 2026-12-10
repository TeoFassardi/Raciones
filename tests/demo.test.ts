import assert from 'node:assert/strict';
import test from 'node:test';
import { demoDonation, demoDonationId, demoRequest, demoStage, sessionStorageKey } from '../lib/demo.ts';

test('demo presets prepare two contributions that cover a fresh order', () => {
  const request = demoRequest('2026-12-11');
  const first = demoDonation('demo-donor-1', request.date);
  const second = demoDonation('demo-donor-2', request.date);
  assert.deepEqual([request.food, request.quantity, request.date], ['Arroz', '10', '2026-12-11']);
  assert.equal(first.quantity, '6');
  assert.equal(second.quantity, '4');
  assert.equal(first.day, request.date);
  assert.notEqual(first.business, second.business);
});

test('demo merchants use distinct session storage and preserve the existing default', () => {
  const first = sessionStorageKey('https://raciones.supabase.co', 'demo-donor-1');
  assert.notEqual(first, sessionStorageKey('https://raciones.supabase.co', 'demo-donor-2'));
  assert.notEqual(first, sessionStorageKey('https://other.supabase.co', 'demo-donor-1'));
  assert.equal(sessionStorageKey('https://raciones.supabase.co', 'default'), undefined);
});

test('the next action follows saved donations and receipt, including after a reload', () => {
  const first = { id: 'first', business_name: demoDonation('demo-donor-1', '').business, received_at: null };
  const second = { id: 'second', business_name: demoDonation('demo-donor-2', '').business, received_at: null };
  assert.deepEqual(demoStage([]), { kind: 'donate', donor: 'demo-donor-1' });
  assert.deepEqual(demoStage([first]), { kind: 'donate', donor: 'demo-donor-2' });
  assert.deepEqual(demoStage([second, first]), { kind: 'receive', id: 'first' });
  assert.deepEqual(demoStage([second, { ...first, received_at: '2026-12-10T22:00:00Z' }]), { kind: 'complete' });
});

test('each demo donation has one stable id across tabs and retries', async () => {
  const order = '67815d3a-2dc3-4409-b860-8c5ec6e52522';
  const first = await demoDonationId(order, 'demo-donor-1');
  assert.match(first, /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(first, await demoDonationId(order, 'demo-donor-1'));
  assert.notEqual(first, await demoDonationId(order, 'demo-donor-2'));
});
