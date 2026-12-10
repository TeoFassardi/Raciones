import type { Donation } from './donations';

export type DemoDonor = 'demo-donor-1' | 'demo-donor-2';
export type SessionProfile = 'default' | DemoDonor;

const demoBusinesses = {
  'demo-donor-1': 'Almacén de prueba',
  'demo-donor-2': 'Mercado de prueba',
};

type DemoStage =
  | { kind: 'donate'; donor: DemoDonor }
  | { kind: 'receive'; id: string }
  | { kind: 'complete' };

export function demoRequest(date: string) {
  return { kitchen: 'Comedor de prueba', food: 'Arroz', quantity: '10', date };
}

export function demoDonation(donor: DemoDonor, day: string) {
  const first = donor === 'demo-donor-1';
  return {
    business: demoBusinesses[donor],
    quantity: first ? '6' : '4',
    location: first ? 'Mostrador del almacén (ejemplo)' : 'Entrada del mercado (ejemplo)',
    day,
    hour: first ? '18:00' : '16:00',
  };
}

export function demoStage(donations: Pick<Donation, 'id' | 'business_name' | 'received_at'>[]): DemoStage {
  const first = donations.find(donation => donation.business_name === demoBusinesses['demo-donor-1']);
  if (!first) return { kind: 'donate', donor: 'demo-donor-1' };
  if (!donations.some(donation => donation.business_name === demoBusinesses['demo-donor-2'])) {
    return { kind: 'donate', donor: 'demo-donor-2' };
  }
  return first.received_at ? { kind: 'complete' } : { kind: 'receive', id: first.id };
}

export async function demoDonationId(requestId: string, donor: DemoDonor) {
  const identity = new TextEncoder().encode(`raciones-demo:${requestId}:${donor}`);
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', identity)).slice(0, 16);
  // Use UUIDv8 for an application-defined identity shared across tabs.
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export function sessionStorageKey(url: string, profile: SessionProfile) {
  return profile === 'default' ? undefined : `raciones:${new URL(url).origin}:${profile}`;
}
