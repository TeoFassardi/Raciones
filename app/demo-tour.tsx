'use client';

import { useEffect, useRef } from 'react';
import { demoStage } from '../lib/demo';
import { kg, pickupTime, progress, type Donation, type FoodRequest } from '../lib/donations';
import DonationForm from './donation-form';

export default function DemoTour({ order, donations, ready, receiving, receive, error, refresh }: {
  order: FoodRequest;
  donations: Donation[];
  ready: boolean;
  receiving: boolean;
  receive: (id: string) => Promise<void>;
  error: string;
  refresh: () => Promise<void>;
}) {
  const stage = demoStage(donations);
  const totals = progress(order.quantity_grams, donations);
  const first = stage.kind === 'donate' && stage.donor === 'demo-donor-1';
  const step = stage.kind === 'donate' ? (first ? 1 : 2) : 3;
  const heading = useRef<HTMLHeadingElement>(null);
  const stageKey = stage.kind === 'donate' ? stage.donor : stage.kind;
  const previousStage = useRef(stageKey);
  const status = totals.remaining ? `Faltan ${kg(totals.remaining)}` : 'Pedido cubierto';
  const slots = Math.min(10, Math.floor(totals.committed / order.quantity_grams * 10));

  useEffect(() => {
    if (stageKey === previousStage.current) return;
    previousStage.current = stageKey;
    heading.current?.focus({ preventScroll: true });
  }, [stageKey]);

  return (
    <div className="tour">
      <nav aria-label="Ruta del pedido"><a href="/">Volver a Raciones</a></nav>
      <div className="tour-board">
        <section className="tour-progress" aria-labelledby="tour-title" data-covered={totals.remaining === 0}>
          <div className="tour-topline">
            <p>Pedido de prueba <span>·</span> {kg(order.quantity_grams)} de arroz</p>
            <span className={ready ? 'connection connected' : 'connection'}>{ready ? 'En vivo' : 'Conectando…'}</span>
          </div>
          <h1 id="tour-title" className="progress-title" aria-live="polite">{status}</h1>
          <div className="portion-strip" role="meter" aria-label="Aportes comprometidos"
            aria-valuemin={0} aria-valuemax={order.quantity_grams}
            aria-valuenow={Math.min(totals.committed, order.quantity_grams)}
            aria-valuetext={`${kg(totals.committed)} de ${kg(order.quantity_grams)}`}>
            {Array.from({ length: 10 }, (_, index) =>
              <span key={index} aria-hidden="true" className={index < slots ? 'filled' : undefined} />)}
          </div>
          <p className="tour-tally"><strong>{kg(totals.committed)}</strong> comprometidos <span>·</span> <strong>{kg(totals.received)}</strong> recibidos</p>
        </section>

        <section className="tour-action" aria-labelledby="tour-action-heading">
          <div className="step-track" role="img" aria-label={stage.kind === 'complete' ? 'Recorrido completo' : `Paso ${step} de 3`}>
            {[1, 2, 3].map(number => <span key={number} className={number <= step ? 'reached' : undefined} />)}
          </div>
          <div className="tour-action-content">
            {stage.kind === 'donate' ? <>
              <h2 id="tour-action-heading" ref={heading} tabIndex={-1}>{first ? 'El almacén aporta 6 kg' : 'El mercado aporta 4 kg'}</h2>
              <p>{first ? 'Confirmá el primer aporte para ver cuánto falta.' : 'Confirmá el segundo aporte para completar el pedido.'}</p>
              <DonationForm key={stage.donor} order={order} donor={stage.donor} canConfirm={ready} />
            </> : stage.kind === 'receive' ? <>
              <h2 id="tour-action-heading" ref={heading} tabIndex={-1}>El primer aporte llegó</h2>
              <p>El comedor ya puede registrar los 6 kg que recibió del almacén.</p>
              <button className="primary-action" disabled={receiving}
                onClick={() => void receive(stage.id)}>{receiving ? 'Registrando…' : 'Marcar 6 kg como recibidos'}</button>
            </> : <>
              <h2 id="tour-action-heading" ref={heading} tabIndex={-1}>¡Demo completa!</h2>
              <p>Dos comercios cubrieron el pedido y el comedor registró la primera entrega.</p>
              <a className="primary-action" href="/">Volver al inicio</a>
            </>}
          </div>
          {error && <p className="error" role="alert">{error} <button className="quiet" onClick={() => void refresh()}>Actualizar</button></p>}
        </section>
      </div>

      {donations.length > 0 && <details className="tour-history">
        <summary>Detalle de aportes ({donations.length})</summary>
        <ul className="donations">{donations.map(donation => <li key={donation.id}>
          <div className="donation-heading"><strong>{donation.business_name}</strong><strong>{kg(donation.quantity_grams)}</strong></div>
          <p>{donation.pickup_location} · Hasta el {pickupTime(donation.pickup_until)}</p>
          <span className="received">{donation.received_at ? 'Recibido' : 'Retiro pendiente'}</span>
        </li>)}</ul>
      </details>}
    </div>
  );
}
