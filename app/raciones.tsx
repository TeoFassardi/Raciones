'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { browserClient, session } from '../lib/supabase';
import { deadline, kg, kilogramsToGrams, localDate, pickupTime, progress, type Donation, type FoodRequest } from '../lib/donations';
import DonationForm from './donation-form';
import DemoTour from './demo-tour';
import DemoGuide from './demo-guide';
import { demoRequest } from '../lib/demo';

const requestFields = 'id,owner_id,kitchen_name,food,quantity_grams,needed_by';
const donationFields = 'id,business_name,quantity_grams,pickup_location,pickup_until,received_at';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default function Raciones({ requestId, demo }: { requestId: string | null; demo: boolean }) {
  return (
    <>
      <a className="skip-link" href="#contenido">Ir al contenido</a>
      <header className="masthead"><a href="/"><span className="brand-mark" aria-hidden="true" />Raciones</a><span>Rosario, Argentina</span></header>
      <main id="contenido">{requestId ? <RequestDetail key={requestId} id={requestId} demo={demo} /> : <KitchenHome />}</main>
      {!requestId && <footer className="site-footer">
        <span>Raciones · Rosario, Argentina</span>
        <a href="https://github.com/TeoFassardi/Raciones">Ver repositorio en GitHub</a>
      </footer>}
    </>
  );
}

function KitchenHome() {
  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [busy, setBusy] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [message, setMessage] = useState('');
  const requestKeys = useRef<{ demo?: string; real?: string }>({});

  useEffect(() => {
    setHydrated(true);
    let active = true;
    async function load() {
      try {
        const { user } = await session();
        const { data, error } = await browserClient().from('food_requests').select(requestFields)
          .eq('owner_id', user.id).order('created_at', { ascending: false });
        if (error) throw error;
        if (active) setRequests(data);
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : 'No se pudieron cargar los pedidos.');
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const demo = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'demo';
    const form = new FormData(event.currentTarget);
    const preset = demo ? demoRequest(localDate(new Date(Date.now() + 86400000))) : null;
    const quantity = kilogramsToGrams(preset?.quantity ?? String(form.get('quantity')));
    const date = preset?.date ?? String(form.get('date'));
    const kitchen = preset?.kitchen ?? String(form.get('kitchen')).trim();
    const food = preset?.food ?? String(form.get('food')).trim();
    if (!quantity || !kitchen || !food || !date || date < localDate()) {
      setMessage('Completá el comedor, el alimento, una cantidad válida en kilos y una fecha desde hoy.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const { user } = await session();
      const id = requestKeys.current[demo ? 'demo' : 'real'] ??= crypto.randomUUID();
      const client = browserClient();
      const { error } = await client.from('food_requests').insert({
        id, kitchen_name: kitchen, food, quantity_grams: quantity, needed_by: date,
      });
      if (error) {
        if (error.code !== '23505') throw error;
        const prior = await client.from('food_requests').select('id').eq('id', id).eq('owner_id', user.id).maybeSingle();
        if (!prior.data) throw error;
      }
      window.location.assign(`/?pedido=${id}${demo ? '&demo=1' : ''}`);
    } catch {
      setMessage('No se pudo confirmar la publicación. Intentá de nuevo.');
      setBusy(false);
    }
  }

  return (
    <>
      <div className="home-hero">
        <section className="intro">
          <h1>Un comedor pide.<br />El barrio aporta.</h1>
          <p>Raciones conecta comedores que necesitan alimentos con comercios que pueden aportar una parte. Cada aporte se suma al mismo pedido.</p>
          <form className="demo-launch" onSubmit={publish}>
            <div className="hero-actions">
              <button id="probar-demo" className="primary-action" type="submit" value="demo" disabled={!hydrated || busy}>
                {busy ? 'Abriendo el pedido…' : 'Probar la demo'}<span className="action-arrow" aria-hidden="true" />
              </button>
              <a href="#como-funciona">Ver cómo funciona</a>
            </div>
            <p>En un solo dispositivo, con datos de prueba.</p>
          </form>
          {message && <p role="alert" className="error">{message}</p>}
        </section>
        <figure className="hero-picture">
          <img src="/arroz.webp" width={960} height={1200} fetchPriority="high" alt="Dos bolsas de arroz llenan un mismo cuenco" />
          <figcaption>
            <strong>6 + 4 = 10 kg</strong>
            <span>Dos aportes, un pedido cubierto.</span>
          </figcaption>
        </figure>
      </div>
      <DemoGuide />
      <section className="future" aria-labelledby="future-title">
        <div className="section-intro">
          <h2 id="future-title">Del ejemplo al barrio</h2>
          <p>La idea es que comedores y comercios de Rosario usen Raciones para coordinar donaciones reales, desde el pedido hasta la entrega.</p>
        </div>
        <ol className="future-steps">
          <li><h3>Una sola publicación</h3><p>El comedor publica el alimento, la cantidad y la fecha límite, y comparte el mismo pedido con varios comercios.</p></li>
          <li><h3>Cada comercio aporta lo que tiene</h3><p>Un almacén puede comprometer una parte. El siguiente comercio ve el mismo pedido y aporta lo que tenga disponible.</p></li>
          <li><h3>Retiros claros y coordinados</h3><p>El comedor consulta dónde y cuándo retirar cada aporte y registra la recepción para llevar la cuenta de lo que ya llegó.</p></li>
        </ol>
      </section>
      <div className="home-tools">
        <details className="home-publish">
          <summary>Publicar un pedido real</summary>
        <form onSubmit={publish} autoComplete="off">
          <fieldset disabled={!hydrated || busy}>
            <label>Nombre del comedor<input name="kitchen" required maxLength={100} /></label>
            <label>Alimento<input name="food" required maxLength={100} /></label>
            <div className="pair">
              <label>Cantidad (kg)<input name="quantity" inputMode="decimal" required /></label>
              <label>Fecha límite<input name="date" type="date" required /></label>
            </div>
            <button type="submit">{busy ? 'Publicando…' : 'Publicar pedido'}</button>
          </fieldset>
        </form>
          {message && <p className="error">{message}</p>}
        </details>
        {requests.length > 0 && <details className="previous">
          <summary>Tus pedidos ({requests.length})</summary>
          <ul>{requests.map(order => <li key={order.id}><a href={`/?pedido=${order.id}${order.kitchen_name === 'Comedor de prueba' ? '&demo=1' : ''}`}>{order.food} <span>{kg(order.quantity_grams)}</span></a></li>)}</ul>
        </details>}
      </div>
    </>
  );
}

function RequestDetail({ id, demo }: { id: string; demo: boolean }) {
  const [order, setOrder] = useState<FoodRequest | null>(null);
  const [owner, setOwner] = useState(false);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [live, setLive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [receiving, setReceiving] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const refresh = useRef<() => Promise<void>>(async () => {});
  const shareInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    let requestSequence = 0;
    let removeChannel = () => {};
    const readDonations = async () => {
      const sequence = ++requestSequence;
      try {
        const client = browserClient();
        const all: Donation[] = [];
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await client.from('donations').select(donationFields)
            .eq('request_id', id).order('created_at').order('id').range(offset, offset + 499);
          if (error) throw error;
          all.push(...data);
          if (data.length < 500) break;
        }
        if (active && sequence === requestSequence) {
          setDonations(all);
          setLoaded(true);
          setError('');
        }
      } catch {
        if (active && sequence === requestSequence) setError('No se pudo actualizar la lista de aportes.');
      }
    };
    refresh.current = readDonations;
    const onVisible = () => { if (document.visibilityState === 'visible') void readDonations(); };

    async function load() {
      if (!uuid.test(id)) { setError('El enlace del pedido no es válido.'); return; }
      try {
        const { user } = await session();
        const client = browserClient();
        const { data, error } = await client.from('food_requests').select(requestFields).eq('id', id).maybeSingle();
        if (!active) return;
        if (error) throw error;
        if (!data) { setError('No encontramos este pedido.'); return; }
        setOwner(data.owner_id === user.id);
        setOrder(data);
        document.addEventListener('visibilitychange', onVisible);
        if (data.owner_id === user.id) {
          const channel = client.channel(`request:${id}:${crypto.randomUUID()}`, {
            config: { postgres_changes_options: { wait: true } },
          })
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donations', filter: `request_id=eq.${id}` }, readDonations)
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'donations', filter: `request_id=eq.${id}` }, readDonations)
            .subscribe(status => {
              if (!active) return;
              setLive(status === 'SUBSCRIBED');
              if (status === 'SUBSCRIBED') void readDonations();
            });
          removeChannel = () => { void client.removeChannel(channel); };
        }
        await readDonations();
      } catch (error) {
        if (active) setError(error instanceof Error ? error.message : 'No se pudo abrir el pedido.');
      }
    }
    void load();
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
      removeChannel();
    };
  }, [id, attempt]);

  async function receive(donationId: string) {
    setReceiving(donationId);
    try {
      const { error } = await browserClient().from('donations').update({ received_at: new Date().toISOString() })
        .eq('request_id', id).eq('id', donationId).is('received_at', null);
      if (error) throw error;
      await refresh.current();
    } catch {
      setError('No se pudo registrar la recepción. Intentá de nuevo.');
    } finally {
      setReceiving(null);
    }
  }

  if (!order) return <section className="sheet" aria-live="polite">
    <h1>{error || 'Cargando pedido…'}</h1>
    {error && <button onClick={() => { setError(''); setAttempt(value => value + 1); }}>Volver a intentar</button>}
  </section>;

  const totals = progress(order.quantity_grams, donations);
  const shareUrl = new URL(`/?pedido=${id}`, window.location.origin).href;
  if (demo && owner && order.kitchen_name === 'Comedor de prueba' && order.needed_by > localDate()) {
    return <DemoTour order={order} donations={donations} ready={loaded && live && !error}
      receiving={receiving !== null} receive={receive} error={error} refresh={() => refresh.current()} />;
  }
  return (
    <>
      <section className="request-banner">
        <div>
          <p className="eyebrow">{order.kitchen_name}</p>
          <h1>{order.food}</h1>
          <p>{kg(order.quantity_grams)} · Hasta el {deadline(order.needed_by)}</p>
        </div>
        {owner && <span className={live ? 'connection connected' : 'connection'}>{live ? 'En vivo' : 'Conectando…'}</span>}
      </section>
      {error && <p role="alert" className="error">{error} <button className="quiet" onClick={() => void refresh.current()}>Actualizar aportes</button></p>}
      {owner ? (
        <div className="detail-grid">
          <section className="sheet progress-panel">
            <p className="eyebrow">Progreso del pedido</p>
            <h2 className="progress-title" aria-live="polite">{totals.remaining ? `Faltan ${kg(totals.remaining)}` : 'Cubierto'}</h2>
            <progress aria-label="Cantidad comprometida" max={order.quantity_grams} value={Math.min(totals.committed, order.quantity_grams)} />
            <dl><div><dt>Comprometidos</dt><dd>{kg(totals.committed)}</dd></div><div><dt>Recibidos</dt><dd>{kg(totals.received)}</dd></div></dl>
            <label>Enlace para comercios<input ref={shareInput} readOnly value={shareUrl} onFocus={event => event.currentTarget.select()} /></label>
            <button onClick={async () => {
              try {
                await navigator.clipboard.writeText(shareUrl);
                setNotice('Enlace copiado.');
              } catch {
                shareInput.current?.select();
                setNotice('El enlace quedó seleccionado para copiarlo.');
              }
            }}>Copiar enlace</button>
            <p role="status">{notice}</p>
          </section>
          <section className="sheet">
            <h2>Aportes confirmados</h2>
            {donations.length ? <ul className="donations">{donations.map(donation => <li key={donation.id}>
              <div className="donation-heading"><strong>{donation.business_name}</strong><strong>{kg(donation.quantity_grams)}</strong></div>
              <p>{donation.pickup_location}<br />Retiro hasta el {pickupTime(donation.pickup_until)}</p>
              {donation.received_at ? <span className="received">Recibido</span> :
                <button className="secondary" disabled={receiving !== null} onClick={() => void receive(donation.id)}>
                  {receiving === donation.id ? 'Registrando…' : 'Marcar como recibido'}
                </button>}
            </li>)}</ul> : <p>Los aportes van a aparecer acá cuando un comercio confirme.</p>}
          </section>
        </div>
      ) : (
        <section className="sheet donor-sheet">
          <h2>Ofrecer un aporte</h2>
          {order.needed_by < localDate() ? <p>Ya pasó la fecha límite de este pedido.</p> :
            <DonationForm order={order} onConfirmed={readOwnDonation} />}
          {donations.length > 0 && <p role="status">Ya hay {kg(donations.reduce((sum, donation) => sum + donation.quantity_grams, 0))} confirmados desde este comercio.</p>}
        </section>
      )}
    </>
  );

  function readOwnDonation() { return refresh.current(); }
}
