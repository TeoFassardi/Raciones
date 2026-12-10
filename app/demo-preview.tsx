'use client';

import { useEffect, useState } from 'react';

const scenes = [
  { event: 'El comedor pide arroz', status: 'Faltan 10 kg', amount: 0 },
  { event: 'El almacén aporta 6 kg', status: 'Faltan 4 kg', amount: 6 },
  { event: 'El mercado suma 4 kg', status: '¡Pedido cubierto!', amount: 10 },
];

export default function DemoPreview() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(true);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (step === scenes.length - 1) setPlaying(false);
      else setStep(step + 1);
    }, 2100);
    return () => window.clearTimeout(timer);
  }, [playing, step]);

  const scene = scenes[step];
  return <section className="preview" aria-labelledby="preview-heading">
    <div className="preview-top">
      <h2 id="preview-heading">Así se llena un pedido</h2>
      <span className="preview-ticket">10 kg de arroz</span>
    </div>
    <div className="rice-tray" aria-hidden="true">
      {Array.from({ length: 10 }, (_, index) => (
        <span key={index} className={`grain-slot ${index < scene.amount ? 'filled' : ''} ${index >= 6 ? 'market' : ''}`}>
          <span className="grain" style={{ animationDelay: `${(index % 6) * 55}ms` }} />
        </span>
      ))}
    </div>
    <div className="preview-caption" aria-live={playing ? 'off' : 'polite'}>
      <p>{scene.event}</p>
      <strong key={step} className={step === 2 ? 'preview-stamp' : undefined}>{scene.status}</strong>
    </div>
    <div className="preview-controls">
      <div aria-label="Pasos del ejemplo" role="group">
        {['Pedido', '+6 kg', '+4 kg'].map((label, index) => (
          <button type="button" key={label} aria-pressed={step === index} onClick={() => {
            setPlaying(false);
            setStep(index);
          }}>{label}</button>
        ))}
      </div>
      <button type="button" className="preview-play" onClick={() => {
        if (playing) setPlaying(false);
        else { setStep(0); setPlaying(true); }
      }}>{playing ? 'Pausar' : 'Reproducir'}</button>
    </div>
  </section>;
}
