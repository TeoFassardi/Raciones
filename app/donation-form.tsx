'use client';

import { useRef, useState, type FormEvent } from 'react';
import { kg, kilogramsToGrams, localDate, type FoodRequest } from '../lib/donations';
import type { Interpretation } from '../lib/interpretation';
import { browserClient, session } from '../lib/supabase';
import { demoDonation, type DemoDonor } from '../lib/demo';

const empty = { business: '', quantity: '', location: '', day: '', hour: '' };

export default function DonationForm({ order, onConfirmed, donor, canConfirm = true }: {
  order: FoodRequest;
  onConfirmed?: () => Promise<void>;
  donor?: DemoDonor;
  canConfirm?: boolean;
}) {
  const preset = donor ? demoDonation(donor, order.needed_by) : null;
  const [draft, setDraft] = useState(() => preset?.draft ?? empty);
  const [description, setDescription] = useState(() => preset?.description ?? '');
  const [suggestion, setSuggestion] = useState('');
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState('');
  const [working, setWorking] = useState<'interpret' | 'confirm' | null>(null);
  const pendingId = useRef<string | undefined>(undefined);

  function change(field: keyof typeof empty, value: string) {
    setDraft(current => ({ ...current, [field]: value }));
  }

  async function interpret() {
    if (working || !description.trim()) return;
    setError('');
    setSuggestion('');
    setConfirmed('');
    setWorking('interpret');
    try {
      const { access_token } = await session(donor);
      const response = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
        body: JSON.stringify({ requestId: order.id, text: description }),
      });
      const value = await response.json();
      if (!response.ok) throw new Error(value.error);
      const result: Interpretation = value;
      setDraft(current => ({
        ...current,
        quantity: result.grams === null ? current.quantity : String(result.grams / 1000),
        location: result.pickupLocation || current.location,
        day: result.pickupDay || current.day,
        hour: result.pickupHour || current.hour,
      }));
      const missing = [
        !draft.business.trim() && 'el nombre del comercio',
        result.grams === null && !kilogramsToGrams(draft.quantity) && 'la cantidad en kilos',
        !result.pickupLocation && !draft.location.trim() && 'el lugar de retiro',
        !result.pickupDay && !draft.day && 'el día de retiro',
        !result.pickupHour && !draft.hour && 'la hora límite de retiro',
      ].filter(Boolean);
      setSuggestion([
        result.food && `Alimento detectado: ${result.food}.`,
        result.question,
        missing.length ? `Completá ${missing.join(', ')}.` : 'Revisá los datos antes de confirmar.',
      ].filter(Boolean).join(' '));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Completá el aporte manualmente.');
    } finally {
      setWorking(null);
    }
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
    setWorking('confirm');
    try {
      const { user } = await session(donor);
      const id = pendingId.current ??= crypto.randomUUID();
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
      setDescription('');
      setSuggestion('');
      setConfirmed(`Aporte de ${kg(savedGrams)} confirmado.`);
      await onConfirmed?.();
    } catch {
      setError('No se pudo verificar la confirmación. Podés volver a intentar.');
    } finally {
      setWorking(null);
    }
  }

  if (donor && confirmed) return <p role="status" className="success">{confirmed}</p>;

  return (
    <>
      {donor !== 'demo-donor-2' && <section className="assist" aria-label="Asistente de aportes">
        <label>Contá qué podés aportar
          <textarea name="description" value={description} onChange={event => setDescription(event.target.value)} rows={3}
            placeholder="Tengo dos bolsas de arroz de 3 kilos y pueden retirar hasta las seis"
            maxLength={800} disabled={!!working} />
        </label>
        <button type="button" className="secondary" disabled={!!working || !description.trim()}
          onClick={() => void interpret()}>{working === 'interpret' ? 'Interpretando…' : 'Completar con IA'}</button>
        <p role="status">{suggestion}</p>
      </section>}
      <form onSubmit={confirm} autoComplete="off">
        <fieldset disabled={!!working}>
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
          <button type="submit" disabled={!canConfirm}>{working === 'confirm' ? 'Confirmando…' : 'Confirmar aporte'}</button>
        </fieldset>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      {confirmed && <p role="status" className="success">{confirmed}</p>}
    </>
  );
}
