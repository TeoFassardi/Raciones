'use client';

import { useEffect, useState } from 'react';
import { kg } from '../lib/donations';
import Portions from './portions';

const frames = [
  { label: 'Pedido', title: 'Faltan 10 kg', committed: 0, received: 0,
    detail: 'El comedor publica qué necesita, cuánto le falta y para cuándo.' },
  { label: '+6 kg', title: 'Faltan 4 kg', committed: 6000, received: 0,
    detail: 'Un almacén confirma 6 kg. El comedor ve el nuevo faltante en el momento.' },
  { label: '+4 kg', title: 'Pedido cubierto', committed: 10000, received: 0,
    detail: 'Otro comercio confirma los 4 kg restantes. Los 10 kg ya están comprometidos.' },
  { label: 'Recepción', title: 'Pedido cubierto', committed: 10000, received: 6000,
    detail: 'El comedor registra que recibió los primeros 6 kg. La cobertura sigue en 10 kg.' },
];

export default function DemoGuide() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const frame = frames[index];

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (index === frames.length - 1) setPlaying(false);
      else setIndex(index + 1);
    }, 1950);
    return () => window.clearTimeout(timer);
  }, [index, playing]);

  return (
    <section id="como-funciona" className="guide" aria-labelledby="guide-title">
      <div className="section-intro">
        <h2 id="guide-title">Cómo funciona la demo</h2>
        <p>Vas a probar el recorrido completo desde un solo dispositivo, con un pedido ficticio y dos aportes. En la prueba real, Supabase guarda los cambios y los muestra en vivo.</p>
      </div>
      <div className="guide-preview">
        <div className="guide-preview-top">
          <p>Vista previa <span>·</span> 10 kg de arroz</p>
          <button type="button" className="guide-play" onClick={() => {
            if (playing) setPlaying(false);
            else { setIndex(index === frames.length - 1 ? 0 : index); setPlaying(true); }
          }}><span className={playing ? 'pause-mark' : 'play-mark'} aria-hidden="true" />
            {playing ? 'Pausar' : 'Reproducir'}
          </button>
        </div>
        <div aria-live={playing ? 'off' : 'polite'}>
          <h3>{frame.title}</h3>
          <Portions committed={frame.committed} target={10000} />
          <p className="guide-tally">{kg(frame.committed)} comprometidos <span>·</span> {kg(frame.received)} recibidos</p>
          <p className="guide-frame-copy">{frame.detail}</p>
        </div>
        <div className="guide-controls" role="group" aria-label="Pasos de la vista previa">
          {frames.map((item, step) => (
            <button type="button" key={item.label} aria-pressed={index === step} onClick={() => {
              setPlaying(false);
              setIndex(step);
            }}>{item.label}</button>
          ))}
        </div>
      </div>
    </section>
  );
}
