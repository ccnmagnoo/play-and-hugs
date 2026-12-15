import { AnimatePresence, animate, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { play } from '../../lib/sound';
import type { AccionPie, Afirmacion, MePongoDePieConfig } from '../../lib/types';
import QuestionImage from '../common/QuestionImage';
import {
  BonusBadge,
  BurstOverlay,
  FinalScreen,
  Screen,
  StartScreen,
  TopBar,
  itemVariants,
  shuffle,
  useBurst,
  useKeys,
  useScoreboard,
} from '../common/shared';

type Phase = 'start' | 'setup' | 'phrase' | 'action' | 'count' | 'reveal' | 'summary' | 'end';

const ACCIONES: Record<AccionPie, { titulo: string; emoji: string; ya: string; quien: string }> = {
  pararse: { titulo: 'Me pongo de pie si…', emoji: '🧍', ya: '¡De pie!', quien: 'personas de pie' },
  'levantar-mano': { titulo: 'Levanto la mano si…', emoji: '🙋', ya: '¡Manos arriba!', quien: 'manos arriba' },
  moverse: { titulo: 'Me muevo a este lado de la sala si…', emoji: '🚶', ya: '¡A moverse!', quien: 'personas que se movieron' },
};

/** Nombres de los rangos según cuántos haya. */
function rangeNames(n: number): string[] {
  switch (n) {
    case 2: return ['Pocos', 'Muchos'];
    case 3: return ['Pocos', 'Algunos', 'Muchos'];
    case 4: return ['Pocos', 'Algunos', 'Muchos', 'Casi todos'];
    case 5: return ['Casi nadie', 'Pocos', 'Algunos', 'Muchos', 'Casi todos'];
    case 6: return ['Casi nadie', 'Pocos', 'Algunos', 'La mitad', 'Muchos', 'Casi todos'];
    default: return Array.from({ length: n }, (_, i) => `Rango ${i + 1}`);
  }
}
const RANGE_COLORS = ['#38bdf8', '#4ade80', '#facc15', '#fb923c', '#f472b6', '#a78bfa'];

interface Resultado {
  a: Afirmacion;
  count: number;
  pct: number;
}

export default function MePongoDePie({ config, homeHref }: { config: MePongoDePieConfig; homeHref: string }) {
  const j = config.juego;
  const acc = ACCIONES[j.accion];
  const score = useScoreboard(config.equipos);
  const multi = score.names.length > 1;

  // Rangos: [0, c1), [c1, c2) ... [cN, 100]
  const bounds = useMemo(() => [0, ...j.cortes, 100], [j.cortes]);
  const ranges = useMemo(
    () => rangeNames(bounds.length - 1).map((name, i) => ({ name, from: bounds[i], to: bounds[i + 1], color: RANGE_COLORS[i % RANGE_COLORS.length] })),
    [bounds],
  );
  const rangeOf = (pct: number) => {
    const i = ranges.findIndex((r, k) => pct < r.to || k === ranges.length - 1);
    return Math.max(0, i);
  };

  const [phase, setPhase] = useState<Phase>('start');
  const [order, setOrder] = useState<Afirmacion[]>(config.afirmaciones);
  const [idx, setIdx] = useState(0);
  const [total, setTotal] = useState(j.participantes || 20);
  const [count, setCount] = useState(0);
  const [preds, setPreds] = useState<(number | null)[]>(() => score.names.map(() => null));
  const [results, setResults] = useState<Resultado[]>([]);
  const [burst, showBurst] = useBurst();

  const a = order[idx];
  const pct = total > 0 ? Math.round((Math.min(count, total) / total) * 100) : 0;
  const isLast = idx + 1 >= order.length;

  /* ------------------------------ flujo ------------------------------ */

  const start = () => {
    play('start');
    score.reset();
    setOrder(j.aleatorio ? shuffle(config.afirmaciones) : config.afirmaciones);
    setResults([]);
    setIdx(0);
    if (j.participantes > 0) {
      setTotal(j.participantes);
      showPhrase(0);
    } else {
      setPhase('setup');
    }
  };

  const showPhrase = (i: number) => {
    play('whoosh');
    setIdx(i);
    setCount(0);
    setPreds(score.names.map(() => null));
    score.setActive(0);
    setPhase('phrase');
  };

  const predict = (team: number, r: number) => {
    play('select');
    setPreds((p) => p.map((v, k) => (k === team ? r : v)));
    // Con el teclado, avanza al siguiente equipo sin predicción
    if (multi) score.setActive((team + 1) % score.names.length);
  };

  const toAction = () => {
    play('start');
    setPhase('action');
  };

  const toCount = () => {
    play('click');
    setPhase('count');
  };

  /** Resultado calculado al revelar; se aplica una sola vez (al terminar el termómetro o al avanzar). */
  const pending = useRef<{ winners: number[]; pts: number; real: number; bonus: number } | null>(null);

  const reveal = () => {
    play('lock');
    const real = rangeOf(pct);
    pending.current = {
      winners: j.prediccion ? score.names.map((_, k) => k).filter((k) => preds[k] === real) : [],
      pts: j.puntos_por_acierto * a.bonus,
      real,
      bonus: a.bonus,
    };
    setResults((r) => [...r, { a, count: Math.min(count, total), pct }]);
    setPhase('reveal');
  };

  const applyPending = (fx: boolean) => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    p.winners.forEach((k) => {
      score.setActive(k);
      score.add(p.pts);
    });
    if (!fx) return;
    if (!j.prediccion) {
      play('reveal');
    } else if (p.winners.length > 0) {
      play(p.bonus > 1 ? 'bonus' : 'correct');
      showBurst(
        {
          kind: p.bonus > 1 ? 'bonus' : 'ok',
          text: `¡${ranges[p.real].name}!`,
          sub: multi ? `+${p.pts} · ${p.winners.map((k) => score.names[k]).join(', ')}` : `+${p.pts} puntos`,
        },
        1800,
      );
    } else {
      play('pass');
      showBurst({ kind: 'pass', text: `¡${ranges[p.real].name}!`, sub: 'Nadie lo predijo' }, 1500);
    }
  };

  /** Se llama cuando el termómetro termina de subir. */
  const onRevealed = () => applyPending(true);

  const next = () => {
    play('click');
    applyPending(false);
    if (!isLast) return showPhrase(idx + 1);
    setPhase(j.resumen_final ? 'summary' : 'end');
  };

  /* ------------------------------ teclado ------------------------------ */

  const rangeKeys: Record<string, () => void> = {};
  if (phase === 'phrase' && j.prediccion) {
    ranges.forEach((_, r) => (rangeKeys[String(r + 1)] = () => predict(score.active, r)));
  }
  useKeys(
    phase === 'setup'
      ? { Enter: () => showPhrase(0) }
      : phase === 'phrase'
        ? { ...rangeKeys, Enter: toAction }
        : phase === 'action'
          ? { Enter: toCount }
          : phase === 'count'
            ? { Enter: reveal }
            : phase === 'reveal'
              ? { Enter: next }
              : phase === 'summary'
                ? { Enter: () => setPhase('end') }
                : {},
  );

  // ↑/↓ cambia el número (Shift = de 5 en 5)
  useEffect(() => {
    if (phase !== 'setup' && phase !== 'count') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const d = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 5 : 1);
      play('tick');
      if (phase === 'setup') setTotal((t) => Math.max(1, t + d));
      else setCount((c) => Math.min(total, Math.max(0, c + d)));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, total]);

  const hasPreds = j.prediccion;

  return (
    <>
      <TopBar
        config={config}
        homeHref={homeHref}
        score={score}
        showScore={phase !== 'start' && hasPreds}
        extra={
          phase !== 'start' &&
          phase !== 'setup' &&
          phase !== 'summary' &&
          phase !== 'end' && (
            <div className="round-pill">
              Frase <b>{idx + 1}</b> / {order.length} · 👥 {total}
            </div>
          )
        }
      />
      <main className="stage-content">
        <AnimatePresence mode="wait">
          {phase === 'start' && (
            <StartScreen
              key="start"
              config={config}
              emoji={acc.emoji}
              onStart={start}
              stats={`${config.afirmaciones.length} frases · ${acc.titulo}`}
            />
          )}

          {phase === 'setup' && (
            <Screen key="setup" className="mp-setup">
              <motion.h1 className="display mp-q" variants={itemVariants}>
                ¿Cuántas personas hay en la sala?
              </motion.h1>
              <motion.div variants={itemVariants}>
                <Stepper value={total} onChange={(v) => setTotal(Math.max(1, v))} />
              </motion.div>
              <motion.p className="mp-help" variants={itemVariants}>
                <kbd>↑</kbd>/<kbd>↓</kbd> de 1 en 1 · <kbd>Shift</kbd> + flechas de 5 en 5
              </motion.p>
              <motion.div variants={itemVariants}>
                <button className="btn big pulse" onClick={() => showPhrase(0)}>
                  ▶ Comenzar <kbd>Enter</kbd>
                </button>
              </motion.div>
            </Screen>
          )}

          {phase === 'phrase' && a && (
            <Screen key={`phrase-${idx}`} className="mp-phrase">
              <div className="mp-phrase-layout">
                <motion.div variants={{ initial: { scale: 0, rotate: -90 }, animate: { scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 160, damping: 14 } } }}>
                  <QuestionImage src={a.imagen} size="min(32vh, 24vw)" fallback={acc.emoji} />
                </motion.div>
                <motion.div className="mp-card glass" variants={itemVariants}>
                  <div className="mp-lead">
                    {acc.emoji} {acc.titulo} <BonusBadge bonus={a.bonus} />
                  </div>
                  <p className="mp-text">{a.texto}</p>
                </motion.div>
              </div>

              {hasPreds && (
                <motion.div className="mp-predict glass" variants={itemVariants}>
                  <div className="mp-predict-title">🔮 ¿Qué parte del grupo se {j.accion === 'pararse' ? 'parará' : j.accion === 'moverse' ? 'moverá' : 'levantará la mano'}?</div>
                  {score.names.map((n, t) => (
                    <div key={n} className={`mp-predict-row ${multi && score.active === t ? 'active' : ''}`}>
                      <span className="mp-team">{multi ? n : 'Predicción del grupo'}</span>
                      {ranges.map((r, k) => (
                        <button
                          key={k}
                          className={`mp-range ${preds[t] === k ? 'picked' : ''}`}
                          style={{ '--rc': r.color } as React.CSSProperties}
                          onClick={() => predict(t, k)}
                        >
                          <b>{r.name}</b>
                          <small>
                            {r.from}–{r.to}%
                          </small>
                          <kbd>{k + 1}</kbd>
                        </button>
                      ))}
                    </div>
                  ))}
                </motion.div>
              )}

              <motion.div variants={itemVariants}>
                <button className="btn big" onClick={toAction}>
                  {acc.emoji} ¡Ahora sí! <kbd>Enter</kbd>
                </button>
              </motion.div>
            </Screen>
          )}

          {phase === 'action' && (
            <motion.section
              key="action"
              className="screen mp-action"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.3, filter: 'blur(8px)' }}
            >
              <motion.div
                className="mp-action-emoji"
                initial={{ y: 200, scale: 0.3 }}
                animate={{ y: [200, -30, 0], scale: [0.3, 1.2, 1] }}
                transition={{ duration: 0.7 }}
              >
                <motion.span animate={{ y: [0, -20, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0.7 }}>
                  {acc.emoji}
                </motion.span>
              </motion.div>
              <motion.h1 className="display mp-action-title" initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1] }} transition={{ delay: 0.2 }}>
                {acc.ya}
              </motion.h1>
              <p className="mp-action-text">{a.texto}</p>
              <button className="btn big" onClick={toCount}>
                🔢 Contar <kbd>Enter</kbd>
              </button>
            </motion.section>
          )}

          {phase === 'count' && (
            <Screen key={`count-${idx}`} className="mp-count">
              <motion.h2 className="display mp-q" variants={itemVariants}>
                ¿Cuántas {acc.quien}?
              </motion.h2>
              <motion.div variants={itemVariants}>
                <Stepper value={count} max={total} onChange={(v) => setCount(Math.min(total, Math.max(0, v)))} suffix={`/ ${total}`} />
              </motion.div>
              <motion.p className="mp-help" variants={itemVariants}>
                <kbd>↑</kbd>/<kbd>↓</kbd> de 1 en 1 · <kbd>Shift</kbd> + flechas de 5 en 5 ·{' '}
                <button className="mp-link" onClick={() => setTotal((t) => t + 1)}>
                  +1 persona en la sala
                </button>
              </motion.p>
              <motion.div variants={itemVariants}>
                <button className="btn big pulse" onClick={reveal}>
                  🌡️ Revelar <kbd>Enter</kbd>
                </button>
              </motion.div>
            </Screen>
          )}

          {phase === 'reveal' && (
            <Screen key={`reveal-${idx}`} className="mp-reveal">
              <div className="mp-reveal-layout">
                <motion.div variants={itemVariants}>
                  <Thermometer pct={pct} ranges={ranges} onDone={onRevealed} />
                </motion.div>
                <div className="mp-reveal-side">
                  <motion.p className="mp-reveal-text" variants={itemVariants}>
                    {acc.emoji} {a.texto}
                  </motion.p>
                  <motion.div className="mp-reveal-count" variants={itemVariants}>
                    <b>{Math.min(count, total)}</b> de {total} {acc.quien}
                  </motion.div>
                  {hasPreds && (
                    <motion.div className="mp-reveal-preds" variants={itemVariants}>
                      {score.names.map((n, t) => {
                        const p = preds[t];
                        const ok = p === rangeOf(pct);
                        return (
                          <span key={n} className={`mp-chip ${p === null ? 'none' : ok ? 'ok' : 'bad'}`}>
                            {multi ? `${n}: ` : 'Predicción: '}
                            {p === null ? '—' : ranges[p].name} {p !== null && (ok ? '✓' : '✗')}
                          </span>
                        );
                      })}
                    </motion.div>
                  )}
                  {a.dato && (
                    <motion.div
                      className="mp-dato glass"
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 2.2 }}
                    >
                      💡 {a.dato}
                    </motion.div>
                  )}
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }}>
                    <button className="btn big" onClick={next}>
                      {isLast ? (j.resumen_final ? '📊 Ver perfil del grupo' : '🏁 Terminar') : 'Siguiente frase ▶'} <kbd>Enter</kbd>
                    </button>
                  </motion.div>
                </div>
              </div>
            </Screen>
          )}

          {phase === 'summary' && (
            <Screen key="summary" className="mp-summary">
              <motion.h1 className="display mp-summary-title" variants={itemVariants}>
                📊 Así es nuestro grupo
              </motion.h1>
              <motion.div className="mp-summary-list" variants={itemVariants}>
                <Summary results={results} accion={acc.emoji} />
              </motion.div>
              <motion.div className="final-actions" variants={itemVariants}>
                {hasPreds ? (
                  <button className="btn big" onClick={() => setPhase('end')}>
                    🏆 Ver puntajes <kbd>Enter</kbd>
                  </button>
                ) : (
                  <button className="btn big" onClick={start}>
                    ↻ Jugar de nuevo
                  </button>
                )}
                <a className="btn ghost" href={homeHref}>
                  ⌂ Menú
                </a>
              </motion.div>
            </Screen>
          )}

          {phase === 'end' && (
            <FinalScreen
              key="end"
              score={score}
              homeHref={homeHref}
              onReplay={start}
              lines={[`${results.length} frases`, `${total} participantes`]}
            />
          )}
        </AnimatePresence>
      </main>
      <BurstOverlay burst={burst} />
    </>
  );
}

/* ------------------------------------------------------------------ */

function Stepper({ value, onChange, max, suffix }: { value: number; onChange: (v: number) => void; max?: number; suffix?: string }) {
  return (
    <div className="stepper">
      <button className="stepper-btn" onClick={() => { play('tick'); onChange(value - 1); }} disabled={value <= 0}>
        −
      </button>
      <div className="stepper-value display">
        <AnimatePresence mode="popLayout">
          <motion.span key={value} initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}>
            {value}
          </motion.span>
        </AnimatePresence>
        {suffix && <small>{suffix}</small>}
      </div>
      <button className="stepper-btn" onClick={() => { play('tick'); onChange(value + 1); }} disabled={max !== undefined && value >= max}>
        +
      </button>
    </div>
  );
}

/** Termómetro que sube hasta `pct` con los rangos de color a un lado. */
function Thermometer({
  pct,
  ranges,
  onDone,
}: {
  pct: number;
  ranges: { name: string; from: number; to: number; color: string }[];
  onDone: () => void;
}) {
  const [shown, setShown] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    let last = 0;
    const ctl = animate(0, pct, {
      duration: 1.2 + pct / 60,
      ease: [0.2, 0.7, 0.3, 1],
      delay: 0.4,
      onUpdate: (v) => {
        const n = Math.round(v);
        if (Math.floor(n / 5) !== Math.floor(last / 5)) play('tick');
        last = n;
        setShown(n);
      },
      onComplete: () => doneRef.current(),
    });
    return () => ctl.stop();
  }, [pct]);

  const H = 360; // alto del tubo en px
  const active = ranges.findIndex((r, k) => shown < r.to || k === ranges.length - 1);
  const color = ranges[Math.max(0, active)]?.color ?? '#ef4444';
  return (
    <div className="thermo">
      <div className="thermo-scale" style={{ height: H }}>
        {ranges.map((r, k) => (
          <div
            key={k}
            className={`thermo-zone ${k === active ? 'on' : ''}`}
            style={{ bottom: `${r.from}%`, height: `${r.to - r.from}%`, '--rc': r.color } as React.CSSProperties}
          >
            <span>{r.name}</span>
          </div>
        ))}
      </div>
      <div className="thermo-body">
        <div className="thermo-tube" style={{ height: H }}>
          <div className="thermo-fill" style={{ height: `${shown}%`, background: color }} />
          {[0, 25, 50, 75, 100].map((t) => (
            <span key={t} className="thermo-tick" style={{ bottom: `${t}%` }}>
              {t}
            </span>
          ))}
        </div>
        <div className="thermo-bulb" style={{ background: color }}>
          <span className="display">{shown}%</span>
        </div>
      </div>
    </div>
  );
}

/** Resumen final: frases ordenadas por porcentaje, agrupadas por categoría si existen. */
function Summary({ results, accion }: { results: Resultado[]; accion: string }) {
  const hasCats = results.some((r) => r.a.categoria);
  const groups = new Map<string, Resultado[]>();
  for (const r of results) {
    const k = hasCats ? r.a.categoria ?? 'Otras' : '';
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const sortedGroups = [...groups.entries()]
    .map(([k, list]) => [k, [...list].sort((x, y) => y.pct - x.pct)] as const)
    .sort((x, y) => Math.max(...y[1].map((r) => r.pct)) - Math.max(...x[1].map((r) => r.pct)));
  let i = 0;
  return (
    <>
      {sortedGroups.map(([cat, list]) => (
        <div key={cat} className="mp-sum-group">
          {cat && <h3>{cat}</h3>}
          {list.map((r) => (
            <div key={r.a.texto} className="mp-sum-row">
              <span className="mp-sum-text">
                {accion} {r.a.texto}
              </span>
              <div className="mp-sum-bar">
                <motion.div
                  className="mp-sum-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${r.pct}%` }}
                  transition={{ delay: 0.3 + i++ * 0.12, duration: 0.8, ease: 'easeOut' }}
                />
                <b>{r.pct}%</b>
              </div>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
