import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { play } from '../../lib/sound';
import type { EncuestaConfig, PreguntaEncuesta } from '../../lib/types';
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

type Phase = 'start' | 'board' | 'steal' | 'done' | 'end';

interface RoundResult {
  /** Equipo que se lleva los puntos (null = nadie) */
  team: number | null;
  pts: number;
  kind: 'completo' | 'errores' | 'robo' | 'robo-fallido' | 'cerrada';
}

/* ------------------------------------------------------------------ */
/*                 Búsqueda de lo que dijo el equipo                   */
/* ------------------------------------------------------------------ */

const STOP = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'al', 'a', 'en', 'y', 'o', 'que', 'se', 'su', 'sus', 'mi', 'mis', 'con', 'por', 'para', 'lo']);

/** Minúsculas, sin tildes ni signos, sin artículos y con plurales simples ("luces" = "luz"). */
function tokens(s: string): string[] {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !STOP.has(t))
    .map((t) => {
      t = t.replace(/z/g, 'c');
      if (t.length > 4 && t.endsWith('es')) return t.slice(0, -2);
      if (t.length > 3 && t.endsWith('s')) return t.slice(0, -1);
      return t;
    });
}

/** Dos palabras se parecen: iguales o con la misma raíz ("apagar" ≈ "apagando"). */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const min = Math.min(a.length, b.length);
  if (min < 4) return false;
  let p = 0;
  while (p < min && a[p] === b[p]) p++;
  return p >= 4 && p / min >= 0.7;
}

const contains = (big: string[], small: string[]) => small.every((w) => big.some((b) => sameWord(b, w)));

/** Puntaje de parecido entre lo escrito y una forma de la respuesta (0 = nada). */
function similarity(input: string[], cand: string[]): number {
  if (!input.length || !cand.length) return 0;
  if (input.join(' ') === cand.join(' ')) return 100;
  if (contains(input, cand)) return 80; // dijo la respuesta y algo más
  if (contains(cand, input) && input.join('').length >= 3) return 60; // dijo parte de la respuesta ("led")
  return 0;
}

function findAnswer(q: PreguntaEncuesta, text: string): number | null {
  const input = tokens(text);
  let best: number | null = null;
  let bestScore = 0;
  q.respuestas.forEach((r, i) => {
    for (const form of [r.texto, ...r.sinonimos]) {
      const sc = similarity(input, tokens(form));
      if (sc > bestScore) {
        bestScore = sc;
        best = i;
      }
    }
  });
  return best;
}

/* ------------------------------------------------------------------ */

export default function Encuesta({ config, homeHref }: { config: EncuestaConfig; homeHref: string }) {
  const j = config.juego;
  const score = useScoreboard(config.equipos);
  const multi = score.names.length > 1;
  const canSteal = j.permitir_robo && multi;

  const [phase, setPhase] = useState<Phase>('start');
  const [order, setOrder] = useState<PreguntaEncuesta[]>(config.preguntas);
  const [idx, setIdx] = useState(0);
  /** Respuestas descubiertas por los equipos (suman) */
  const [found, setFound] = useState<Set<number>>(new Set());
  /** Respuestas mostradas al cerrar la ronda (no suman) */
  const [shown, setShown] = useState<Set<number>>(new Set());
  const [strikes, setStrikes] = useState(0);
  const [pot, setPot] = useState(0);
  const [result, setResult] = useState<RoundResult | null>(null);
  const [flash, setFlash] = useState<{ n: number; id: number } | null>(null);
  const [text, setText] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [burst, showBurst] = useBurst();
  const control = useRef(0);
  /** Hay una transición programada: ignora teclas hasta que ocurra */
  const busy = useRef(false);
  const later = (fn: () => void, ms: number) => {
    busy.current = true;
    window.setTimeout(() => {
      busy.current = false;
      fn();
    }, ms);
  };
  const inputRef = useRef<HTMLInputElement>(null);

  const q = order[idx];
  const isLast = idx + 1 >= order.length;
  const n = q?.respuestas.length ?? 0;

  /* ------------------------------ flujo ------------------------------ */

  const start = () => {
    play('start');
    score.reset();
    const o = j.aleatorio ? shuffle(config.preguntas) : config.preguntas;
    setOrder(o);
    openQuestion(0);
  };

  const openQuestion = (i: number) => {
    play('whoosh');
    setIdx(i);
    setFound(new Set());
    setShown(new Set());
    setStrikes(0);
    setPot(0);
    setResult(null);
    setText('');
    setHint(null);
    busy.current = false;
    if (j.inicio === 'alternar') score.setActive(i % score.names.length);
    else if (j.inicio === 'primero') score.setActive(0);
    setPhase('board');
  };

  /** Cierra la ronda y entrega los puntos. */
  const finish = (team: number | null, pts: number, kind: RoundResult['kind']) => {
    setResult({ team, pts, kind });
    setPot(pts);
    setPhase('done');
    setHint(null);
    if (team !== null && pts > 0) {
      score.setActive(team);
      score.add(pts);
    }
    const who = team !== null && multi ? score.names[team] : '';
    if (kind === 'robo') {
      play('bonus');
      showBurst({ kind: 'bonus', text: '¡Robo exitoso!', sub: `+${pts} · ${who}` }, 2000);
    } else if (kind === 'completo') {
      play('bonus');
      showBurst({ kind: 'bonus', text: '¡Tablero completo!', sub: `+${pts}${who ? ` · ${who}` : ''}` }, 2000);
    } else if (pts > 0) {
      play('reveal');
      showBurst({ kind: 'ok', text: `+${pts}`, sub: who || undefined }, 1500);
    }
  };

  const reveal = (i: number) => {
    if (busy.current || !q || i < 0 || i >= n || found.has(i) || shown.has(i)) return;
    const pts = q.respuestas[i].puntos * q.bonus;
    setHint(null);

    if (phase === 'board') {
      const next = new Set(found).add(i);
      setFound(next);
      const newPot = pot + pts;
      setPot(newPot);
      play(q.bonus > 1 ? 'bonus' : 'correct');
      if (next.size === n) later(() => finish(score.active, newPot, 'completo'), 900);
    } else if (phase === 'steal') {
      setFound(new Set(found).add(i));
      play('correct');
      later(() => finish(score.active, pot + pts, 'robo'), 700);
    } else if (phase === 'done') {
      // El presentador muestra a mano las que faltaron
      play('whoosh');
      setShown(new Set(shown).add(i));
    }
  };

  const strike = () => {
    if (busy.current || (phase !== 'board' && phase !== 'steal')) return;
    setHint(null);
    play('wrong');
    if (phase === 'steal') {
      setFlash({ n: 1, id: Date.now() });
      later(() => finish(control.current, pot, 'robo-fallido'), 900);
      return;
    }
    const s = strikes + 1;
    setStrikes(s);
    setFlash({ n: s, id: Date.now() });
    if (s < j.errores_maximos) return;
    if (canSteal && found.size < n) {
      control.current = score.active;
      later(() => {
        play('whistle');
        score.nextTeam();
        setPhase('steal');
      }, 1000);
    } else {
      later(() => finish(score.active, pot, 'errores'), 1000);
    }
  };

  /** Enter: cierra la ronda o pasa a la siguiente pregunta. */
  const advance = () => {
    if (busy.current) return;
    if (phase === 'board') {
      play('click');
      finish(score.active, pot, 'cerrada');
    } else if (phase === 'steal') {
      play('click');
      finish(control.current, pot, 'robo-fallido');
    } else if (phase === 'done') {
      play('click');
      if (isLast) setPhase('end');
      else openQuestion(idx + 1);
    }
  };

  /** Busca lo que escribió el presentador. */
  const search = () => {
    const t = text.trim();
    if (!t || !q || busy.current) return;
    const i = findAnswer(q, t);
    setText('');
    if (i === null) {
      play('tick');
      setHint(`No encontré «${t}». Si no está en el tablero, marca error con X.`);
    } else if (found.has(i) || shown.has(i)) {
      play('tick');
      setHint(`«${q.respuestas[i].texto}» ya está en el tablero.`);
    } else {
      reveal(i);
    }
  };

  // Al cerrar la ronda se muestran las respuestas que nadie dijo
  useEffect(() => {
    if (phase !== 'done' || !q) return;
    const missing = q.respuestas.map((_, i) => i).filter((i) => !found.has(i));
    const timers = missing.map((i, k) =>
      window.setTimeout(() => {
        play('tick');
        setShown((s) => new Set(s).add(i));
      }, 1400 + k * 450),
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, idx]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1000);
    return () => clearTimeout(t);
  }, [flash]);

  /* ------------------------------ teclado ------------------------------ */

  const playing = phase === 'board' || phase === 'steal' || phase === 'done';
  const numKeys: Record<string, () => void> = {};
  if (playing) for (let k = 0; k < n; k++) numKeys[String(k + 1)] = () => reveal(k);
  useKeys(
    playing
      ? {
          ...numKeys,
          x: strike,
          Enter: advance,
          '/': () => inputRef.current?.focus(),
        }
      : {},
  );

  /* ------------------------------ vista ------------------------------ */

  const rows = n <= 4 ? n : Math.ceil(n / 2);
  const stealer = score.names[score.active];

  return (
    <>
      <TopBar
        config={config}
        homeHref={homeHref}
        score={score}
        showScore={phase !== 'start'}
        extra={
          playing && (
            <div className="round-pill">
              Pregunta <b>{idx + 1}</b> / {order.length}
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
              emoji="📋"
              onStart={start}
              stats={`${config.preguntas.length} preguntas · ${j.errores_maximos} errores${canSteal ? ' y robo' : ''}`}
            />
          )}

          {playing && q && (
            <Screen key={`q-${idx}`} className="enc-screen">
              <div className="enc-head">
                <motion.div variants={{ initial: { scale: 0, rotate: -90 }, animate: { scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 160, damping: 14 } } }}>
                  <QuestionImage src={q.imagen} size="min(20vh, 15vw)" fallback="📋" />
                </motion.div>
                <motion.div className="enc-question glass" variants={itemVariants}>
                  <div className="enc-lead">
                    📋 Le preguntamos a la gente… <BonusBadge bonus={q.bonus} />
                  </div>
                  <p className="enc-text">{q.pregunta}</p>
                </motion.div>
              </div>

              <motion.div
                className={`enc-board ${n > 4 ? 'two' : ''}`}
                style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}
                variants={itemVariants}
              >
                {q.respuestas.map((r, i) => (
                  <Tile
                    key={i}
                    n={i + 1}
                    texto={r.texto}
                    puntos={r.puntos * q.bonus}
                    state={found.has(i) ? 'found' : shown.has(i) ? 'shown' : 'hidden'}
                    onClick={() => reveal(i)}
                  />
                ))}
              </motion.div>

              <motion.div className="enc-bar glass" variants={itemVariants}>
                <div className="enc-pot">
                  <small>En juego</small>
                  <AnimatePresence mode="popLayout">
                    <motion.b
                      key={pot}
                      className="display"
                      initial={{ y: -20, opacity: 0, scale: 1.5 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={{ y: 20, opacity: 0 }}
                    >
                      {pot}
                    </motion.b>
                  </AnimatePresence>
                </div>

                <div className="enc-strikes" title={`${strikes} de ${j.errores_maximos} errores`}>
                  {Array.from({ length: j.errores_maximos }).map((_, k) => (
                    <span key={k} className={k < strikes ? 'on' : ''}>
                      ✗
                    </span>
                  ))}
                </div>

                <div className="enc-status">
                  {phase === 'board' && (
                    <>
                      🎤 Responde: <b>{multi ? score.names[score.active] : 'el grupo'}</b>
                    </>
                  )}
                  {phase === 'steal' && (
                    <motion.span className="enc-steal" initial={{ scale: 0.6 }} animate={{ scale: [0.6, 1.15, 1] }}>
                      🦹 ¡Robo! <b>{stealer}</b>: una sola respuesta para llevarse {pot}
                    </motion.span>
                  )}
                  {phase === 'done' && result && <ResultText result={result} names={score.names} multi={multi} />}
                </div>

                {phase !== 'done' ? (
                  <form
                    className="enc-input"
                    onSubmit={(e) => {
                      e.preventDefault();
                      search();
                    }}
                  >
                    <input
                      ref={inputRef}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') inputRef.current?.blur();
                      }}
                      placeholder="Escribe lo que dijo el equipo…"
                      aria-label="Respuesta del equipo"
                      autoComplete="off"
                    />
                    <button type="submit" className="btn" disabled={!text.trim()}>
                      🔍
                    </button>
                    <button type="button" className="btn bad" onClick={strike}>
                      ✗ <kbd>X</kbd>
                    </button>
                  </form>
                ) : (
                  <button className="btn big pulse" onClick={advance}>
                    {isLast ? '🏁 Ver puntajes' : 'Siguiente pregunta ▶'} <kbd>Enter</kbd>
                  </button>
                )}
              </motion.div>

              <AnimatePresence>
                {hint && (
                  <motion.p className="enc-hint" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    {hint}
                  </motion.p>
                )}
              </AnimatePresence>

              <p className="enc-help">
                <kbd>1</kbd>–<kbd>{n}</kbd> revela · <kbd>X</kbd> error · <kbd>/</kbd> escribir · <kbd>Enter</kbd>{' '}
                {phase === 'done' ? 'siguiente' : 'cerrar ronda'}
              </p>
            </Screen>
          )}

          {phase === 'end' && (
            <FinalScreen key="end" score={score} homeHref={homeHref} onReplay={start} lines={[`${order.length} preguntas`]} />
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {flash && (
          <motion.div
            key={flash.id}
            className="enc-flash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
          >
            {Array.from({ length: flash.n }).map((_, k) => (
              <motion.span
                key={k}
                initial={{ scale: 3, rotate: -20, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 14, delay: k * 0.06 }}
              >
                ✗
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <BurstOverlay burst={burst} />
    </>
  );
}

/* ------------------------------------------------------------------ */

function Tile({
  n,
  texto,
  puntos,
  state,
  onClick,
}: {
  n: number;
  texto: string;
  puntos: number;
  state: 'hidden' | 'found' | 'shown';
  onClick: () => void;
}) {
  const open = state !== 'hidden';
  return (
    <button className={`enc-tile ${state}`} onClick={onClick} disabled={open} aria-label={open ? `${texto}, ${puntos} puntos` : `Respuesta ${n}`}>
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.span
            key="back"
            className="enc-tile-face back"
            initial={{ rotateX: -90 }}
            animate={{ rotateX: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <span className="enc-tile-text">{texto}</span>
            <span className="enc-tile-pts display">{puntos}</span>
          </motion.span>
        ) : (
          <motion.span
            key="front"
            className="enc-tile-face front"
            exit={{ rotateX: 90 }}
            transition={{ duration: 0.2, ease: 'easeIn' }}
          >
            <span className="enc-tile-num display">{n}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

function ResultText({ result, names, multi }: { result: RoundResult; names: string[]; multi: boolean }) {
  const who = result.team !== null ? (multi ? names[result.team] : 'El grupo') : 'Nadie';
  const msg: Record<RoundResult['kind'], string> = {
    completo: '🎉 ¡Tablero completo!',
    errores: '✗ Sin más intentos.',
    robo: '🦹 ¡Robo exitoso!',
    'robo-fallido': '🛡️ El robo falló.',
    cerrada: '⏹ Ronda cerrada.',
  };
  return (
    <span>
      {msg[result.kind]} <b>{who}</b> {result.pts > 0 ? `+${result.pts}` : 'no suma'}
    </span>
  );
}
