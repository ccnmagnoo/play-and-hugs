import { AnimatePresence, motion, useIsPresent, type Variants } from 'framer-motion';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { isMuted, onMuteChange, play, setMuted, unlockAudio } from '../../lib/sound';
import type { BaseConfig, Bonus } from '../../lib/types';

/* ------------------------------------------------------------------ */
/*                         Transiciones                                */
/* ------------------------------------------------------------------ */

export const screenVariants: Variants = {
  initial: { opacity: 0, scale: 0.85, y: 60, rotateX: 18, filter: 'blur(12px)' },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    rotateX: 0,
    filter: 'blur(0px)',
    transition: { type: 'spring', stiffness: 160, damping: 18, staggerChildren: 0.08, delayChildren: 0.1 },
  },
  exit: { opacity: 0, scale: 1.1, y: -40, filter: 'blur(14px)', transition: { duration: 0.35, ease: 'easeIn' } },
};

export const itemVariants: Variants = {
  initial: { opacity: 0, y: 30, scale: 0.9 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 260, damping: 20 } },
  exit: { opacity: 0, y: -10 },
};

/** Envoltorio de pantalla con transición animada (usar dentro de AnimatePresence mode="wait"). */
export function Screen({ children, className = '', style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <motion.section
      className={`screen ${className}`}
      style={{ perspective: 1200, ...style }}
      variants={screenVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {children}
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/*                         Puntaje / equipos                           */
/* ------------------------------------------------------------------ */

export interface Scoreboard {
  names: string[];
  scores: number[];
  active: number;
  setActive: (i: number) => void;
  add: (pts: number) => void;
  nextTeam: () => void;
  reset: () => void;
  total: number;
}

export function useScoreboard(teams: string[]): Scoreboard {
  const names = teams.length ? teams : ['Puntaje'];
  const [scores, setScores] = useState<number[]>(() => names.map(() => 0));
  const [active, setActiveState] = useState(0);
  const activeRef = useRef(0);
  const setActive = useCallback((i: number) => {
    activeRef.current = i;
    setActiveState(i);
  }, []);
  const add = useCallback(
    (pts: number) => setScores((s) => s.map((v, i) => (i === activeRef.current ? Math.max(0, v + pts) : v))),
    [],
  );
  const nextTeam = useCallback(() => setActive((activeRef.current + 1) % names.length), [names.length, setActive]);
  const reset = useCallback(() => {
    setScores(names.map(() => 0));
    setActive(0);
  }, [names.length, setActive]);
  return { names, scores, active, setActive, add, nextTeam, reset, total: scores.reduce((a, b) => a + b, 0) };
}

function ScoreChip({ name, value, active, onClick, multi }: { name: string; value: number; active: boolean; onClick?: () => void; multi: boolean }) {
  return (
    <motion.button
      layout
      className={`score-chip ${active && multi ? 'active' : ''}`}
      onClick={onClick}
      title={multi ? 'Clic para seleccionar el equipo que responde' : undefined}
      disabled={!multi}
    >
      <span className="score-name">{multi ? name : '⭐'}</span>
      <AnimatePresence mode="popLayout">
        <motion.span
          key={value}
          className="score-value"
          initial={{ y: -24, opacity: 0, scale: 1.6 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 18 }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

/* ------------------------------------------------------------------ */
/*                         Barra superior                              */
/* ------------------------------------------------------------------ */

export function TopBar({
  config,
  homeHref,
  score,
  showScore,
  extra,
}: {
  config: BaseConfig;
  homeHref: string;
  score: Scoreboard;
  showScore: boolean;
  extra?: ReactNode;
}) {
  const [muted, setM] = useState(isMuted());
  const [fs, setFs] = useState(false);
  useEffect(() => {
    const off = onMuteChange(setM);
    const onFs = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      off();
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);
  const multi = score.names.length > 1;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <a className="icon-btn" href={homeHref} title="Volver al menú" onClick={() => play('click')}>
          ⌂
        </a>
        <div className="topbar-title">
          <strong>{config.titulo}</strong>
          {config.subtitulo && <span>{config.subtitulo}</span>}
        </div>
      </div>
      <div className="topbar-center">{extra}</div>
      <div className="topbar-right">
        <AnimatePresence>
          {showScore && (
            <motion.div
              className="scores"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {score.names.map((n, i) => (
                <ScoreChip
                  key={n + i}
                  name={n}
                  value={score.scores[i]}
                  active={score.active === i}
                  multi={multi}
                  onClick={() => {
                    play('select');
                    score.setActive(i);
                  }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        <button
          className="icon-btn"
          title={muted ? 'Activar sonido' : 'Silenciar'}
          onClick={() => {
            unlockAudio();
            setMuted(!muted);
          }}
        >
          {muted ? '🔇' : '🔊'}
        </button>
        <button
          className="icon-btn"
          title="Pantalla completa (F)"
          onClick={() => toggleFullscreen()}
        >
          {fs ? '🗗' : '⛶'}
        </button>
      </div>
    </header>
  );
}

export function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.();
}

/* ------------------------------------------------------------------ */
/*                         Pantalla de inicio                          */
/* ------------------------------------------------------------------ */

export function StartScreen({
  config,
  emoji,
  onStart,
  stats,
}: {
  config: BaseConfig;
  emoji: string;
  onStart: () => void;
  stats: string;
}) {
  // Mientras la pantalla sale (animación), ya no debe responder al teclado
  const isPresent = useIsPresent();
  useKeys(isPresent ? { Enter: onStart, ' ': onStart } : {});
  return (
    <Screen className="start-screen">
      {config.logos.length > 0 && (
        <motion.div className="logos" variants={itemVariants}>
          {config.logos.map((l, i) => (
            <img key={i} src={l} alt="" className="logo" />
          ))}
        </motion.div>
      )}
      <motion.div className="start-emoji" variants={itemVariants}>
        <motion.span animate={{ rotate: [0, -10, 10, -6, 0], scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 2.4, repeatDelay: 1 }}>
          {emoji}
        </motion.span>
      </motion.div>
      <motion.h1 className="display start-title" variants={itemVariants}>
        {config.titulo}
      </motion.h1>
      {config.subtitulo && (
        <motion.div className="start-sub" variants={itemVariants}>
          {config.subtitulo}
        </motion.div>
      )}
      {config.descripcion && (
        <motion.p className="start-desc" variants={itemVariants}>
          {config.descripcion}
        </motion.p>
      )}
      {config.instrucciones.length > 0 && (
        <motion.ul className="start-rules glass" variants={itemVariants}>
          {config.instrucciones.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </motion.ul>
      )}
      <motion.div variants={itemVariants} className="start-actions">
        <button className="btn big pulse" onClick={onStart}>
          ▶ ¡Comenzar!
        </button>
        <span className="start-stats">{stats}</span>
      </motion.div>
    </Screen>
  );
}

/* ------------------------------------------------------------------ */
/*                         Pantalla final                              */
/* ------------------------------------------------------------------ */

export function FinalScreen({
  score,
  lines,
  onReplay,
  homeHref,
}: {
  score: Scoreboard;
  lines: string[];
  onReplay: () => void;
  homeHref: string;
}) {
  useEffect(() => {
    play('win');
  }, []);
  const multi = score.names.length > 1;
  const ranking = score.names
    .map((n, i) => ({ n, v: score.scores[i] }))
    .sort((a, b) => b.v - a.v);
  return (
    <Screen className="final-screen">
      <Confetti />
      <motion.div className="final-trophy" variants={itemVariants}>
        🏆
      </motion.div>
      <motion.h1 className="display final-title" variants={itemVariants}>
        ¡Juego terminado!
      </motion.h1>
      {multi ? (
        <motion.ol className="ranking" variants={itemVariants}>
          {ranking.map((r, i) => (
            <li key={r.n} className={i === 0 ? 'first' : ''}>
              <span>{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`}</span>
              <strong>{r.n}</strong>
              <em>{r.v} pts</em>
            </li>
          ))}
        </motion.ol>
      ) : (
        <motion.div className="final-score display" variants={itemVariants}>
          <CountUp to={score.total} /> <small>puntos</small>
        </motion.div>
      )}
      <motion.div className="final-lines" variants={itemVariants}>
        {lines.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </motion.div>
      <motion.div className="final-actions" variants={itemVariants}>
        <button className="btn big" onClick={onReplay}>
          ↻ Jugar de nuevo
        </button>
        <a className="btn ghost" href={homeHref}>
          ⌂ Menú
        </a>
      </motion.div>
    </Screen>
  );
}

function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const loop = () => {
      const k = Math.min(1, (performance.now() - t0) / 1400);
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <span>{v}</span>;
}

/* ------------------------------------------------------------------ */
/*                         Confeti                                     */
/* ------------------------------------------------------------------ */

export function Confetti({ count = 160 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const resize = () => {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const colors = ['#facc15', '#f472b6', '#22d3ee', '#4ade80', '#a78bfa', '#fb923c', '#ffffff'];
    const parts = Array.from({ length: count }, () => ({
      x: Math.random() * c.width,
      y: -20 - Math.random() * c.height * 0.8,
      vx: (Math.random() - 0.5) * 3,
      vy: 2 + Math.random() * 4,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      w: 8 + Math.random() * 8,
      h: 4 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let raf = 0;
    const start = performance.now();
    const loop = () => {
      g.clearRect(0, 0, c.width, c.height);
      const elapsed = performance.now() - start;
      for (const p of parts) {
        p.x += p.vx + Math.sin((elapsed + p.y) / 400);
        p.y += p.vy;
        p.r += p.vr;
        if (p.y > c.height + 20 && elapsed < 4000) {
          p.y = -20;
          p.x = Math.random() * c.width;
        }
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.color;
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        g.restore();
      }
      if (elapsed < 9000) raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [count]);
  return <canvas ref={ref} className="confetti" />;
}

/* ------------------------------------------------------------------ */
/*                    Explosión de resultado / bonus                   */
/* ------------------------------------------------------------------ */

export type Burst = { kind: 'ok' | 'bad' | 'pass' | 'bonus' | 'stop'; text: string; sub?: string; id: number } | null;

export function BurstOverlay({ burst }: { burst: Burst }) {
  return (
    <AnimatePresence>
      {burst && (
        <motion.div
          key={burst.id}
          className={`burst burst-${burst.kind}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
        >
          <motion.div
            className="burst-inner display"
            initial={{ scale: 0.2, rotate: -12 }}
            animate={{ scale: [0.2, 1.25, 1], rotate: [-12, 6, 0] }}
            exit={{ scale: 1.6, opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          >
            {burst.text}
            {burst.sub && <small>{burst.sub}</small>}
          </motion.div>
          {(burst.kind === 'bonus' || burst.kind === 'ok') && <Sparkles />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Sparkles() {
  return (
    <div className="sparkles">
      {Array.from({ length: 18 }).map((_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const d = 220 + (i % 3) * 80;
        return (
          <motion.span
            key={i}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, scale: [0, 1.4, 0.6], opacity: [1, 1, 0] }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          >
            ✦
          </motion.span>
        );
      })}
    </div>
  );
}

/** Hook para mostrar una explosión temporal */
export function useBurst(): [Burst, (b: Omit<NonNullable<Burst>, 'id'>, ms?: number) => void] {
  const [burst, setBurst] = useState<Burst>(null);
  const timer = useRef<number>(undefined);
  const show = useCallback((b: Omit<NonNullable<Burst>, 'id'>, ms = 1300) => {
    clearTimeout(timer.current);
    setBurst({ ...b, id: Date.now() });
    timer.current = window.setTimeout(() => setBurst(null), ms);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [burst, show];
}

export function BonusBadge({ bonus, className = '' }: { bonus: Bonus; className?: string }) {
  if (bonus === 1) return null;
  return (
    <motion.span
      className={`bonus-badge x${bonus} ${className}`}
      animate={{ scale: [1, 1.12, 1], rotate: [0, -4, 4, 0] }}
      transition={{ repeat: Infinity, duration: 1.4 }}
    >
      ★ x{bonus}
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/*                         Teclado / temporizador                      */
/* ------------------------------------------------------------------ */

/** Atajos de teclado para el presentador (se ignoran mientras se escribe). */
export function useKeys(map: Record<string, (() => void) | undefined | false>) {
  const ref = useRef(map);
  ref.current = map;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // defaultPrevented: otra pantalla ya usó esta tecla (evita que un Enter inicie y responda a la vez)
      if (e.repeat || e.defaultPrevented || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const fn = ref.current[e.key] ?? ref.current[e.key.toLowerCase()];
      if (fn) {
        e.preventDefault();
        fn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** Temporizador regresivo con pausa. Devuelve segundos restantes. */
export function useCountdown(seconds: number, running: boolean, onEnd: () => void, resetKey: unknown) {
  const [left, setLeft] = useState(seconds);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  useEffect(() => setLeft(seconds), [seconds, resetKey]);
  useEffect(() => {
    if (!running || seconds <= 0) return;
    const id = window.setInterval(() => {
      setLeft((l) => {
        const n = l - 1;
        if (n <= 5 && n > 0) play('tick');
        if (n <= 0) {
          clearInterval(id);
          setTimeout(() => endRef.current(), 0);
          return 0;
        }
        return n;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, seconds, resetKey]);
  return left;
}

export function TimerRing({ left, total, size = 84 }: { left: number; total: number; size?: number }) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  const k = total > 0 ? left / total : 1;
  const color = k > 0.5 ? '#4ade80' : k > 0.2 ? '#facc15' : '#ef4444';
  return (
    <div className={`timer-ring ${k <= 0.2 ? 'danger' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#ffffff30" strokeWidth="8" fill="#0005" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - k)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s' }}
        />
      </svg>
      <span>{formatTime(left)}</span>
    </div>
  );
}

export const formatTime = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}`);

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
