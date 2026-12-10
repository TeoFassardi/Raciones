'use client';

import { useRef, useState, type FormEvent } from 'react';
import { kg, kilogramsToGrams, localDate, type FoodRequest } from '../lib/donations';
import { browserClient, session } from '../lib/supabase';
import { demoDonation, demoDonationId, type DemoDonor } from '../lib/demo';

const empty = { business: '', quantity: '', location: '', day: '', hour: '' };

export default function DonationForm({ order, onConfirmed, donor, canConfirm = true }: {
  order: FoodRequest;
  onConfirmed?: () => Promise<void>;
  donor?: DemoDonor;
  canConfirm?: boolean;
}) {
  const [draft, setDraft] = useState(() => donor ? demoDonation(donor, order.needed_by) : empty);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState('');
  const [working, setWorking] = useState(false);
  const pendingId = useRef<string | undefined>(undefined);

  function change(field: keyof typeof empty, value: string) {
    setDraft(current => ({ ...current, [field]: value }));
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working || !canConfirm) return;
    const grams = kilogramsToGrams(draft.quantity);
    const pickup = new Date(`${draft.day}T${draft.hour}:00-03:00`);
    if (!grams || !draft.business.trim() || !draft.location.trim()) {
      setError('Completá el comercio, la cantidad en kilos y el lugar de retiro.');
      return;
    }
    if (Number.isNaN(pickup.valueOf()) || pickup <= new Date() || draft.day > order.needed_by) {
      setError('Elegí un día y una hora futuros, dentro de la fecha límite del pedido.');
      return;
    }
    setError('');
    setConfirmed('');
    setWorking(true);
    try {
      const { user } = await session(donor);
      const id = pendingId.current ??= donor ? await demoDonationId(order.id, donor) : crypto.randomUUID();
      const client = browserClient(donor);
      const { error } = await client.from('donations').insert({
        id, request_id: order.id, business_name: draft.business.trim(), quantity_grams: grams,
        pickup_location: draft.location.trim(), pickup_until: pickup.toISOString(),
      });
      let savedGrams = grams;
      if (error) {
        if (error.code !== '23505') throw error;
        const prior = await client.from('donations').select('quantity_grams')
          .eq('id', id).eq('request_id', order.id).eq('donor_id', user.id).maybeSingle();
        if (prior.error || !prior.data) throw error;
        savedGrams = prior.data.quantity_grams;
      }
      pendingId.current = undefined;
      setDraft(empty);
      setConfirmed(`Aporte de ${kg(savedGrams)} confirmado.`);
      await onConfirmed?.();
    } catch {
      setError('No se pudo verificar la confirmación. Podés volver a intentar.');
    } finally {
      setWorking(false);
    }
  }

  if (donor) {
    return <form onSubmit={confirm} className="tour-confirm">
      <button className="primary-action" type="submit" disabled={!canConfirm || working || !!confirmed}>
        {confirmed ? 'Aporte guardado' : working ? 'Guardando…' : `Confirmar ${draft.quantity} kg`}
      </button>
      {error && <p role="alert" className="error">{error}</p>}
      {confirmed && <p role="status">Actualizando el pedido en vivo…</p>}
    </form>;
  }

  return (
    <>
      <form onSubmit={confirm} autoComplete="off">
        <fieldset disabled={working}>
          <legend>Datos del aporte de {order.food}</legend>
          <div className="pair">
            <label>Comercio<input name="business" required maxLength={100} value={draft.business} onChange={event => change('business', event.target.value)} /></label>
            <label>Cantidad (kg)<input name="quantity" required inputMode="decimal" value={draft.quantity} onChange={event => change('quantity', event.target.value)} /></label>
          </div>
          <label>Lugar de retiro<input name="pickupLocation" required maxLength={240} value={draft.location} onChange={event => change('location', event.target.value)} /></label>
          <div className="pair">
            <label>Día de retiro<input name="pickupDay" required type="date" min={localDate()} max={order.needed_by} value={draft.day} onChange={event => change('day', event.target.value)} /></label>
            <label>Retiro hasta<input name="pickupHour" required type="time" value={draft.hour} onChange={event => change('hour', event.target.value)} /></label>
          </div>
          <button type="submit" disabled={!canConfirm}>{working ? 'Confirmando…' : 'Confirmar aporte'}</button>
        </fieldset>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      {confirmed && <p role="status" className="success">{confirmed}</p>}
    </>
  );
}
