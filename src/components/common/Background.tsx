import type { ReactElement } from 'react';
import type { Tema } from '../../lib/types';

/** Íconos temáticos (energía / naturaleza) en SVG simple */
const ICONS: Record<string, ReactElement> = {
  sun: (
    <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="13" fill="#fde047" />{Array.from({ length: 8 }).map((_, i) => (<rect key={i} x="30" y="4" width="4" height="12" rx="2" fill="#fde047" transform={`rotate(${i * 45} 32 32)`} />))}</svg>
  ),
  bolt: (
    <svg viewBox="0 0 64 64"><path d="M36 4 14 36h14l-4 24 26-34H36z" fill="#facc15" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /></svg>
  ),
  leaf: (
    <svg viewBox="0 0 64 64"><path d="M10 54C10 24 30 8 56 8c0 28-16 46-46 46z" fill="#4ade80" /><path d="M12 52 44 20" stroke="#166534" strokeWidth="3" strokeLinecap="round" /></svg>
  ),
  drop: (
    <svg viewBox="0 0 64 64"><path d="M32 6C22 22 14 32 14 42a18 18 0 0 0 36 0c0-10-8-20-18-36z" fill="#38bdf8" /><circle cx="25" cy="42" r="4" fill="#e0f2fe" /></svg>
  ),
  turbine: (
    <svg viewBox="0 0 64 64"><rect x="30" y="30" width="4" height="32" fill="#e2e8f0" /><g className="spin-slow" style={{ transformOrigin: '32px 30px' }}>{[0, 120, 240].map((r) => (<path key={r} d="M32 30 29 6q3-3 6 0z" fill="#f8fafc" transform={`rotate(${r} 32 30)`} />))}</g><circle cx="32" cy="30" r="3.5" fill="#94a3b8" /></svg>
  ),
  atom: (
    <svg viewBox="0 0 64 64" fill="none" stroke="#c4b5fd" strokeWidth="3"><ellipse cx="32" cy="32" rx="26" ry="10" /><ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(60 32 32)" /><ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(-60 32 32)" /><circle cx="32" cy="32" r="5" fill="#f0abfc" stroke="none" /></svg>
  ),
  star: (
    <svg viewBox="0 0 64 64"><path d="m32 4 8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 24l20-2z" fill="#fef08a" /></svg>
  ),
  plug: (
    <svg viewBox="0 0 64 64"><rect x="18" y="20" width="28" height="24" rx="6" fill="#f472b6" /><rect x="24" y="8" width="4" height="14" rx="2" fill="#e2e8f0" /><rect x="36" y="8" width="4" height="14" rx="2" fill="#e2e8f0" /><path d="M32 44v14" stroke="#f472b6" strokeWidth="5" strokeLinecap="round" /></svg>
  ),
};

const FLOATERS = [
  { icon: 'sun', x: 6, y: 12, s: 90, d: 0, t: 14 },
  { icon: 'bolt', x: 88, y: 18, s: 70, d: -3, t: 11 },
  { icon: 'leaf', x: 12, y: 78, s: 70, d: -6, t: 13 },
  { icon: 'turbine', x: 90, y: 72, s: 110, d: -2, t: 16 },
  { icon: 'drop', x: 48, y: 90, s: 50, d: -8, t: 12 },
  { icon: 'atom', x: 72, y: 6, s: 60, d: -5, t: 15 },
  { icon: 'star', x: 30, y: 6, s: 40, d: -1, t: 9 },
  { icon: 'plug', x: 3, y: 46, s: 55, d: -7, t: 13 },
  { icon: 'star', x: 96, y: 45, s: 34, d: -4, t: 10 },
  { icon: 'leaf', x: 66, y: 88, s: 46, d: -9, t: 14 },
];

export default function Background({ tema }: { tema: Tema }) {
  return (
    <div className="bg" aria-hidden="true">
      {tema.fondo && <div className="bg-image" style={{ backgroundImage: `url("${tema.fondo}")` }} />}
      <div className="bg-rays" />
      <span className="bg-blob" style={{ background: tema.acento, top: '-12vmax', left: '-10vmax' }} />
      <span className="bg-blob" style={{ background: tema.secundario, bottom: '-14vmax', right: '-8vmax', animationDelay: '-7s' }} />
      <span className="bg-blob small" style={{ background: '#ffffff', top: '35%', left: '60%', animationDelay: '-3s' }} />
      {tema.iconos &&
        FLOATERS.map((f, i) => (
          <span
            key={i}
            className="bg-floater"
            style={{
              left: `${f.x}%`,
              top: `${f.y}%`,
              width: f.s,
              height: f.s,
              animationDelay: `${f.d}s`,
              animationDuration: `${f.t}s`,
            }}
          >
            {ICONS[f.icon]}
          </span>
        ))}
      <div className="bg-dots" />
    </div>
  );
}
