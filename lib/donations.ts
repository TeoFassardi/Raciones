export const timeZone = 'America/Argentina/Buenos_Aires';

export type FoodRequest = {
  id: string;
  owner_id: string;
  kitchen_name: string;
  food: string;
  quantity_grams: number;
  needed_by: string;
};

export type Donation = {
  id: string;
  business_name: string;
  quantity_grams: number;
  pickup_location: string;
  pickup_until: string;
  received_at: string | null;
};

export function kilogramsToGrams(value: string) {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d+(?:\.\d{1,3})?$/.test(normalized)) return null;
  const grams = Math.round(Number(normalized) * 1000);
  return grams >= 1 && grams <= 100000000 ? grams : null;
}

export function progress(target: number, donations: Pick<Donation, 'quantity_grams' | 'received_at'>[]) {
  let committed = 0;
  let received = 0;
  for (const donation of donations) {
    committed += donation.quantity_grams;
    if (donation.received_at) received += donation.quantity_grams;
  }
  return { committed, remaining: Math.max(0, target - committed), received };
}

export const kg = (grams: number) => new Intl.NumberFormat('es-AR').format(grams / 1000) + ' kg';

export const localDate = (date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

export const deadline = (value: string) =>
  new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', dateStyle: 'long' }).format(new Date(value + 'T00:00:00Z'));

export const pickupTime = (value: string) =>
  new Intl.DateTimeFormat('es-AR', { timeZone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
