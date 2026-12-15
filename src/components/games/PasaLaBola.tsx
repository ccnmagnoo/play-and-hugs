import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { play, startMusic, stopMusic } from '../../lib/sound';
import type { PasaBolaConfig, PasaBolaQuestion } from '../../lib/types';
import QuestionImage from '../common/QuestionImage';
import {
  BonusBadge,
  BurstOverlay,
  FinalScreen,
  Screen,
  StartScreen,
  TimerRing,
  TopBar,
  itemVariants,
  shuffle,
  useBurst,
  useCountdown,
  useKeys,
  useScoreboard,
} from '../common/shared';

type Phase = 'start' | 'ready' | 'playing' | 'stop' | 'question' | 'end';
const LETTERS = ['A', 'B', 'C', 'D'];

export default function PasaLaBola({ config, homeHref }: { config: PasaBolaConfig; homeHref: string }) {
  const j = config.juego;
  const score = useScoreboard(config.equipos);
  const [phase, setPhase] = useState<Phase>('start');
  const [order, setOrder] = useState<PasaBolaQuestion[]>(config.preguntas);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [stats, setStats] = useState({ ok: 0, bad: 0 });
  const [burst, showBurst] = useBurst();
  const stopTimer = useRef<number>(undefined);
  const songIdx = useRef(-1);
  const [song, setSong] = useState<string | null>(null);

  /** Elige la siguiente canción: en orden (rotar) o al azar sin repetir la anterior. */
  const nextSong = (): string | undefined => {
    const list = j.musica;
    if (list.length === 0) return undefined;
    let i: number;
    if (j.orden_musica === 'aleatorio' && list.length > 1) {
      do i = Math.floor(Math.random() * list.length);
      while (i === songIdx.current);
    } else {
      i = (songIdx.current + 1) % list.length;
    }
    songIdx.current = i;
    return list[i];
  };
  const multi = score.names.length > 1;

  const q = order[idx];

  useEffect(
    () => () => {
      clearTimeout(stopTimer.current);
      stopMusic(0);
    },
    [],
  );

  const start = () => {
    play('start');
    score.reset();
    setOrder(j.aleatorio ? shuffle(config.preguntas) : config.preguntas);
    setIdx(0);
    setStats({ ok: 0, bad: 0 });
    songIdx.current = -1;
    setPhase('ready');
  };

  const stopNow = () => {
    clearTimeout(stopTimer.current);
    stopMusic(0.05);
    play('whistle');
    setPhase('stop');
    stopTimer.current = window.setTimeout(() => {
      play('whoosh');
      setPhase('question');
    }, 2200);
  };

  const spin = () => {
    play('click');
    setRevealed(false);
    setPicked(null);
    setAnswered(false);
    setPhase('playing');
    const url = nextSong();
    setSong(url ?? null);
    startMusic({ url, volume: j.volumen_musica });
    const secs = j.min_segundos + Math.random() * (j.max_segundos - j.min_segundos);
    clearTimeout(stopTimer.current);
    stopTimer.current = window.setTimeout(stopNow, secs * 1000);
  };

  const reveal = () => {
    if (phase !== 'question' || revealed) return;
    play('reveal');
    setRevealed(true);
  };

  const grade = (ok: boolean) => {
    if (phase !== 'question' || answered) return;
    setAnswered(true);
    setRevealed(true);
    setStats((s) => ({ ok: s.ok + (ok ? 1 : 0), bad: s.bad + (ok ? 0 : 1) }));
    if (ok) {
      const pts = j.puntos_por_acierto * q.bonus;
      score.add(pts);
      if (q.bonus > 1) {
        play('bonus');
        showBurst({ kind: 'bonus', text: `¡BONUS x${q.bonus}!`, sub: `+${pts} puntos` }, 1600);
      } else {
        play('correct');
        showBurst({ kind: 'ok', text: '¡Muy bien!', sub: `+${pts} puntos` }, 1200);
      }
    } else {
      play('wrong');
      showBurst({ kind: 'bad', text: '¡Casi!', sub: q.respuesta ? `Era: ${q.respuesta}` : undefined }, 1400);
    }
  };

  const pick = (i: number) => {
    if (phase !== 'question' || answered || q.alternativas === undefined || i >= q.alternativas.length) return;
    setPicked(i);
    if (q.correcta === undefined) {
      play('select');
      return;
    }
    play('lock');
    setTimeout(() => grade(i === q.correcta), 1200);
  };

  const nextRound = () => {
    play('click');
    if (idx + 1 >= order.length) {
      setPhase('end');
      return;
    }
    setIdx(idx + 1);
    setPhase('ready');
  };

  const left = useCountdown(j.tiempo_respuesta, phase === 'question' && !answered, () => reveal(), idx);

  useKeys(
    phase === 'ready'
      ? { Enter: spin, ' ': spin }
      : phase === 'playing'
        ? { s: stopNow, Enter: stopNow }
        : phase === 'question'
          ? {
              r: reveal,
              Enter: answered ? nextRound : () => grade(true),
              x: () => grade(false),
              Backspace: () => grade(false),
              ArrowRight: answered ? nextRound : undefined,
              '1': () => pick(0),
              '2': () => pick(1),
              '3': () => pick(2),
              '4': () => pick(3),
            }
          : {},
  );

  const hasAutoAnswer = q?.alternativas && q.correcta !== undefined;

  return (
    <>
      <TopBar
        config={config}
        homeHref={homeHref}
        score={score}
        showScore={phase !== 'start'}
        extra={
          phase !== 'start' &&
          phase !== 'end' && (
            <div className="round-pill">
              Ronda <b>{idx + 1}</b> / {order.length}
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
              emoji="⚽"
              onStart={start}
              stats={`${config.preguntas.length} preguntas · la música para entre ${j.min_segundos} y ${j.max_segundos} s`}
            />
          )}

          {phase === 'ready' && (
            <Screen key={`ready-${idx}`} className="pb-ready">
              <motion.div className="pb-round display" variants={itemVariants}>
                Ronda {idx + 1}
              </motion.div>
              <motion.div variants={itemVariants}>
                <motion.div
                  className="pb-ball big"
                  animate={{ y: [0, -40, 0], rotate: [0, 180, 360] }}
                  transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
                >
                  <Ball />
                </motion.div>
              </motion.div>
              <motion.p className="pb-hint" variants={itemVariants}>
                Cuando suene la música, ¡pasen la bola! Al detenerse, quien la tenga responde.
              </motion.p>
              <motion.div variants={itemVariants}>
                <button className="btn big pulse" onClick={spin}>
                  🎵 ¡Que suene la música! <kbd>Enter</kbd>
                </button>
              </motion.div>
            </Screen>
          )}

          {phase === 'playing' && (
            <motion.section
              key="playing"
              className="screen pb-playing"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6, filter: 'blur(8px)', transition: { duration: 0.25 } }}
            >
              <div className="pb-track">
                <motion.div
                  className="pb-ball"
                  animate={{ x: ['-38vw', '38vw', '-38vw'], y: [0, -120, 0, -120, 0], rotate: [0, 720, 1440] }}
                  transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut' }}
                >
                  <Ball />
                </motion.div>
              </div>
              <motion.h1
                className="display pb-title"
                animate={{ scale: [1, 1.08, 1], rotate: [-2, 2, -2] }}
                transition={{ repeat: Infinity, duration: 0.9 }}
              >
                ¡Pasa la bola!
              </motion.h1>
              <div className="eq">
                {Array.from({ length: 24 }).map((_, i) => (
                  <span key={i} style={{ animationDelay: `${(i * 97) % 600}ms`, animationDuration: `${380 + ((i * 53) % 300)}ms` }} />
                ))}
              </div>
              <div className="notes" aria-hidden>
                {['♪', '♫', '♩', '♬', '♪', '♫'].map((n, i) => (
                  <span key={i} style={{ left: `${10 + i * 15}%`, animationDelay: `${i * 0.5}s` }}>
                    {n}
                  </span>
                ))}
              </div>
              {song && <div className="now-playing">🎵 {songName(song)}</div>}
              <button className="btn ghost" onClick={stopNow}>
                ⏹ Detener ahora <kbd>S</kbd>
              </button>
            </motion.section>
          )}

          {phase === 'stop' && (
            <motion.section
              key="stop"
              className="screen pb-stop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 2, transition: { duration: 0.35 } }}
            >
              <motion.div
                className="stop-sign display"
                initial={{ scale: 0, rotate: -45 }}
                animate={{ scale: [0, 1.3, 1], rotate: [-45, 10, 0] }}
                transition={{ duration: 0.6 }}
              >
                ¡ALTO!
              </motion.div>
              <motion.p className="stop-sub" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                ¿Quién tiene la bola? 🙋
              </motion.p>
            </motion.section>
          )}

          {phase === 'question' && q && (
            <Screen key={`q-${idx}`} className="pb-question">
              <div className="pb-q-layout">
                <motion.div variants={{ initial: { scale: 0, rotate: 120 }, animate: { scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 140, damping: 14 } } }}>
                  <CoinImage src={q.imagen} revealed={revealed} size="min(42vh, 32vw)" />
                </motion.div>
                <motion.div className="pb-q-card glass" variants={itemVariants}>
                  <div className="alt-q-head">
                    <span>Ronda {idx + 1}{multi ? ` · ${score.names[score.active]}` : ''}</span>
                    <BonusBadge bonus={q.bonus} />
                    {j.tiempo_respuesta > 0 && !answered && <TimerRing left={left} total={j.tiempo_respuesta} size={70} />}
                  </div>
                  <p className="pb-q-text">{q.pregunta}</p>

                  {q.alternativas && (
                    <div className="answers compact">
                      {q.alternativas.map((a, i) => {
                        let cls = '';
                        if (picked === i && !answered) cls = 'locked';
                        if (answered && q.correcta === i) cls = 'correct';
                        else if (answered && picked === i) cls = 'wrong';
                        return (
                          <button key={i} className={`answer ${cls}`} onClick={() => pick(i)} disabled={answered}>
                            <span className="answer-letter">{LETTERS[i]}</span>
                            <span className="answer-text">{a}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {q.respuesta && (
                    <div className="rosco-answer-slot">
                      <AnimatePresence mode="wait">
                        {revealed ? (
                          <motion.div key="a" className="rosco-answer display" initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }}>
                            {q.respuesta}
                          </motion.div>
                        ) : (
                          <motion.button key="b" className="reveal-btn" onClick={reveal} exit={{ opacity: 0 }}>
                            👁 Ver respuesta <kbd>R</kbd>
                          </motion.button>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </motion.div>
              </div>

              <motion.div className="rosco-actions" variants={itemVariants}>
                {!answered ? (
                  !hasAutoAnswer && (
                    <>
                      <button className="btn ok" onClick={() => grade(true)}>
                        ✓ Acierto <kbd>Enter</kbd>
                      </button>
                      <button className="btn bad" onClick={() => grade(false)}>
                        ✗ Error <kbd>X</kbd>
                      </button>
                    </>
                  )
                ) : (
                  <motion.button className="btn big" onClick={nextRound} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5, type: 'spring' }}>
                    {idx + 1 >= order.length ? '🏁 Ver resultados' : '⚽ Siguiente ronda'} <kbd>Enter</kbd>
                  </motion.button>
                )}
              </motion.div>
            </Screen>
          )}

          {phase === 'end' && (
            <FinalScreen
              key="end"
              score={score}
              homeHref={homeHref}
              onReplay={start}
              lines={[`✓ ${stats.ok} aciertos`, `✗ ${stats.bad} errores`, `${order.length} rondas`]}
            />
          )}
        </AnimatePresence>
      </main>
      <BurstOverlay burst={burst} />
    </>
  );
}

/** Nombre legible de la canción a partir de su URL: "mi_cancion-01.mp3" → "mi cancion 01" */
function songName(url: string) {
  const f = decodeURIComponent(url.split('/').pop() ?? '').replace(/\.[a-z0-9]+$/i, '');
  return f.replace(/[_-]+/g, ' ').trim();
}

/**
 * Moneda de dos caras: muestra una interrogación mientras se responde y,
 * al revelar el resultado, gira como moneda (2 vueltas) hasta mostrar la imagen.
 */
function CoinImage({ src, revealed, size }: { src?: string; revealed: boolean; size: string }) {
  const flip = !!src && revealed;
  return (
    <div className="pb-coin" style={{ width: size }}>
      <motion.div
        className="pb-coin-inner"
        initial={false}
        animate={{ rotateY: flip ? 900 : 0, scale: flip ? [1, 1.15, 1] : 1 }}
        transition={{ duration: flip ? 1.4 : 0, ease: [0.25, 0.8, 0.3, 1] }}
      >
        <div className="pb-coin-face">
          <QuestionImage size={size} fallback="❓" />
        </div>
        <div className="pb-coin-face back">
          <QuestionImage src={src} size={size} fallback="❓" />
        </div>
      </motion.div>
    </div>
  );
}

/** Bola de colores en SVG */
function Ball() {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%">
      <defs>
        <radialGradient id="ballShine" cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id="ballClip">
          <circle cx="50" cy="50" r="46" />
        </clipPath>
      </defs>
      <g clipPath="url(#ballClip)">
        <rect width="100" height="100" fill="#ef4444" />
        <path d="M50 0 L100 0 L100 50 Z M50 50 L100 50 L100 100 Z" fill="#facc15" />
        <path d="M0 0 L50 0 L50 50 Z M0 50 L50 50 L50 100 Z" fill="#3b82f6" />
        <path d="M50 50 L0 100 L50 100 Z M50 50 L100 0 L50 0Z" fill="#22c55e" />
      </g>
      <circle cx="50" cy="50" r="46" fill="url(#ballShine)" />
      <circle cx="50" cy="50" r="46" fill="none" stroke="#fff" strokeWidth="3" />
    </svg>
  );
}
