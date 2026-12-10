export type DemoDonor = 'demo-donor-1' | 'demo-donor-2';
export type SessionProfile = 'default' | DemoDonor;

export function demoRequest(date: string) {
  return { kitchen: 'Comedor de prueba', food: 'Arroz', quantity: '10', date };
}

export function demoDonation(donor: DemoDonor, day: string) {
  const first = donor === 'demo-donor-1';
  return {
    description: first ? 'Tengo dos bolsas de arroz de 3 kilos y pueden retirar mañana hasta las seis.' : '',
    draft: {
      business: first ? 'Almacén de prueba' : 'Mercado de prueba',
      quantity: first ? '6' : '4',
      location: first ? 'Mostrador del almacén (ejemplo)' : 'Entrada del mercado (ejemplo)',
      day,
      hour: first ? '18:00' : '16:00',
    },
  };
}

export function sessionStorageKey(url: string, profile: SessionProfile) {
  return profile === 'default' ? undefined : `raciones:${new URL(url).origin}:${profile}`;
}
