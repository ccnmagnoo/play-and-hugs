import { AnimatePresence, motion, type Variants } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { play } from '../../lib/sound';
import type { DeEspaldasConfig, ModoEspaldas, Tarjeta } from '../../lib/types';
import QuestionImage from '../common/QuestionImage';
import {
  BonusBadge,
  BurstOverlay,
  Confetti,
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

type Phase = 'start' | 'turn' | 'countdown' | 'play' | 'timeup' | 'end';
type Result = 'ok' | 'pass' | 'tabu';

const MODOS: Record<ModoEspaldas, { icon: string; label: string; hint: string }> = {
  describir: { icon: '🗣️', label: 'Describir', hint: 'Den pistas sin decir la palabra ni las prohibidas' },
  mimica: { icon: '🤸', label: 'Mímica', hint: '¡Solo gestos: sin hablar ni hacer sonidos!' },
  'una-palabra': { icon: '☝️', label: 'Una palabra', hint: 'Cada pista debe ser una sola palabra' },
};

/** Salida de la tarjeta según el resultado: acierto sube, pasa se va al lado, tabú cae. */
const cardVariants: Variants = {
  initial: { rotateY: -90, opacity: 0, scale: 0.8 },
  animate: { rotateY: 0, opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 200, damping: 20 } },
  exit: (r: Result) =>
    r === 'ok'
      ? { y: -260, scale: 0.6, opacity: 0, rotate: 8, transition: { duration: 0.35 } }
      : r === 'pass'
        ? { x: -500, opacity: 0, rotate: -20, transition: { duration: 0.35 } }
        : { y: 260, opacity: 0, rotate: -6, transition: { duration: 0.35 } },
};

export default function DeEspaldas({ config, homeHref }: { config: DeEspaldasConfig; homeHref: string }) {
  const j = config.juego;
  const score = useScoreboard(config.equipos);
  const totalTurns = score.names.length * j.rondas_por_equipo;

  const [phase, setPhase] = useState<Phase>('start');
  const [deck, setDeck] = useState<Tarjeta[]>(config.tarjetas);
  const [seq, setSeq] = useState(0); // cambia en cada tarjeta para animar
  const [turn, setTurn] = useState(0);
  const [passesLeft, setPassesLeft] = useState(j.pasadas_por_ronda);
  const [log, setLog] = useState<{ t: Tarjeta; r: Result }[]>([]);
  const [lastResult, setLastResult] = useState<Result>('pass');
  const [paused, setPaused] = useState(false);
  const [count, setCount] = useState(3);
  const [dato, setDato] = useState<{ text: string; id: number } | null>(null);
  const [outOfCards, setOutOfCards] = useState(false);
  const [burst, showBurst] = useBurst();
  const timers = useRef<number[]>([]);
  const busy = useRef(false);

  const team = turn % score.names.length;
  const round = Math.floor(turn / score.names.length) + 1;
  const multi = score.names.length > 1;
  const card = deck[0];

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const timeUp = () => {
    if (phase !== 'play') return;
    play('whistle');
    setPaused(false);
    setDato(null);
    setPhase('timeup');
  };
  const left = useCountdown(j.segundos_por_ronda, phase === 'play' && !paused, timeUp, turn);

  /* ------------------------------ flujo ------------------------------ */

  const start = () => {
    play('start');
    clearTimers();
    score.reset();
    setDeck(j.aleatorio ? shuffle(config.tarjetas) : [...config.tarjetas]);
    setTurn(0);
    setOutOfCards(false);
    setPhase('turn');
  };

  const showTurn = (t: number) => {
    score.setActive(t % score.names.length);
    play('whoosh');
    setTurn(t);
    setPhase('turn');
  };

  const go = () => {
    play('lock');
    setCount(3);
    setPhase('countdown');
    [1, 2, 3].forEach((k) =>
      later(() => {
        if (k < 3) {
          setCount(3 - k);
          play('tick');
        } else {
          play('start');
          setPassesLeft(j.pasadas_por_ronda);
          setLog([]);
          setSeq((s) => s + 1);
          busy.current = false;
          setPhase('play');
        }
      }, k * 900),
    );
    play('tick');
  };

  const nextTurn = () => {
    play('click');
    if (outOfCards || turn + 1 >= totalTurns) {
      clearTimers();
      setPhase('end');
      return;
    }
    showTurn(turn + 1);
  };

  /** Aplica el resultado a la tarjeta actual y pasa a la siguiente. */
  const resolve = (r: Result) => {
    if (phase !== 'play' || paused || busy.current || !card) return;
    if (r === 'pass' && passesLeft <= 0) {
      play('wrong');
      showBurst({ kind: 'pass', text: 'Sin pasadas', sub: '¡Sigan intentando!' }, 900);
      return;
    }
    busy.current = true;
    later(() => (busy.current = false), 350);
    setLastResult(r);
    setLog((l) => [...l, { t: card, r }]);

    if (r === 'ok') {
      const pts = j.puntos_por_acierto * card.bonus;
      score.add(pts);
      if (card.bonus > 1) {
        play('bonus');
        showBurst({ kind: 'bonus', text: `¡BONUS x${card.bonus}!`, sub: `+${pts} puntos` }, 1200);
      } else {
        play('correct');
        showBurst({ kind: 'ok', text: '¡Sí!', sub: `+${pts}` }, 800);
      }
      if (card.dato) {
        const id = Date.now();
        setDato({ text: `${card.palabra}: ${card.dato}`, id });
        later(() => setDato((d) => (d?.id === id ? null : d)), 4500);
      }
    } else if (r === 'tabu') {
      play('wrong');
      if (j.penalizacion_tabu) score.add(-j.penalizacion_tabu);
      showBurst(
        {
          kind: 'bad',
          text: card.modo === 'mimica' ? '¡Hablaron!' : '¡Prohibida!',
          sub: j.penalizacion_tabu ? `-${j.penalizacion_tabu} puntos` : undefined,
        },
        1000,
      );
    } else {
      play('pass');
      setPassesLeft((p) => p - 1);
    }

    // Acierto y tabú descartan la tarjeta; pasar la manda al final del mazo.
    const rest = deck.slice(1);
    const next = r === 'pass' ? [...rest, card] : rest;
    setDeck(next);
    setSeq((s) => s + 1);
    if (next.length === 0) {
      setOutOfCards(true);
      later(() => {
        play('whistle');
        setPhase('timeup');
      }, 700);
    }
  };

  useKeys(
    phase === 'turn'
      ? { Enter: go, ' ': go }
      : phase === 'play'
        ? {
            Enter: () => resolve('ok'),
            ' ': () => resolve('pass'),
            x: () => resolve('tabu'),
            Escape: () => setPaused((p) => !p),
          }
        : phase === 'timeup'
          ? { Enter: nextTurn }
          : {},
  );

  const turnOk = log.filter((l) => l.r === 'ok');
  const turnPoints =
    turnOk.reduce((a, l) => a + j.puntos_por_acierto * l.t.bonus, 0) -
    log.filter((l) => l.r === 'tabu').length * j.penalizacion_tabu;
  const modo = card ? MODOS[card.modo] : MODOS[j.modo];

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
              Ronda <b>{round}</b> / {j.rondas_por_equipo}
              {multi && <> · {score.names[team]}</>}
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
              emoji="🙈"
              onStart={start}
              stats={`${config.tarjetas.length} tarjetas · ${j.segundos_por_ronda} s por ronda · ${MODOS[j.modo].icon} ${MODOS[j.modo].label}`}
            />
          )}

          {phase === 'turn' && (
            <Screen key={`turn-${turn}`} className="de-turn">
              <motion.div className="de-turn-emoji" variants={itemVariants}>
                <motion.span animate={{ rotateY: [0, 180, 360] }} transition={{ repeat: Infinity, duration: 2.4, repeatDelay: 0.6 }}>
                  🧍
                </motion.span>
              </motion.div>
              <motion.h1 className="display de-turn-title" variants={itemVariants}>
                {multi ? `Turno de ${score.names[team]}` : `Ronda ${round}`}
              </motion.h1>
              <motion.div className="de-steps glass" variants={itemVariants}>
                <div>
                  <b>1</b> Elijan un voluntario
                </div>
                <div>
                  <b>2</b> Se para <u>de espaldas</u> a la pantalla, mirando al público
                </div>
                <div>
                  <b>3</b> {MODOS[j.modo].icon} {MODOS[j.modo].hint}
                </div>
                <div>
                  <b>4</b> ¡Adivinen todas las que puedan en {j.segundos_por_ronda} segundos!
                </div>
              </motion.div>
              <motion.div variants={itemVariants}>
                <button className="btn big pulse" onClick={go}>
                  🙈 ¡Listos! <kbd>Enter</kbd>
                </button>
              </motion.div>
            </Screen>
          )}

          {phase === 'countdown' && (
            <motion.section key="countdown" className="screen" exit={{ opacity: 0, scale: 2, transition: { duration: 0.25 } }}>
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={count}
                  className="display de-count"
                  initial={{ scale: 3, opacity: 0, rotate: -20 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.3, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                >
                  {count}
                </motion.div>
              </AnimatePresence>
              <p className="de-count-sub">🙈 ¡Voluntario, no mires la pantalla!</p>
            </motion.section>
          )}

          {phase === 'play' && (
            <motion.section
              key="play"
              className="screen de-play"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, filter: 'blur(10px)' }}
            >
              <div className="de-board" style={{ perspective: 1200 }}>
                <AnimatePresence mode="wait" custom={lastResult}>
                  {card && (
                    <motion.div
                      key={seq}
                      className="de-card"
                      custom={lastResult}
                      variants={cardVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                    >
                      <QuestionImage src={card.imagen} size="min(36vh, 26vw)" fallback="🙈" />
                      <div className="de-card-body glass">
                        <div className="de-card-head">
                          <span className={`de-mode m-${card.modo}`}>
                            {MODOS[card.modo].icon} {MODOS[card.modo].label}
                          </span>
                          <BonusBadge bonus={card.bonus} />
                        </div>
                        <div className="display de-word">{card.palabra}</div>
                        {card.modo === 'mimica' ? (
                          <div className="de-forbidden">
                            <span className="de-forbidden-label">🤐 Sin hablar ni hacer sonidos</span>
                          </div>
                        ) : (
                          card.prohibidas.length > 0 && (
                            <div className="de-forbidden">
                              <span className="de-forbidden-label">🚫 No digan:</span>
                              {card.prohibidas.map((p) => (
                                <span key={p} className="de-tabu">
                                  {p}
                                </span>
                              ))}
                            </div>
                          )
                        )}
                        {card.modo === 'una-palabra' && <div className="de-hint">☝️ Pistas de una sola palabra</div>}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="de-controls">
                <TimerRing left={left} total={j.segundos_por_ronda} size={110} />
                <div className="de-counters">
                  <span className="c-ok">✓ {turnOk.length}</span>
                  <span className="c-pass">↷ {passesLeft}</span>
                </div>
                <button className="btn ok" onClick={() => resolve('ok')}>
                  ✓ Acierto <kbd>Enter</kbd>
                </button>
                <button className="btn pass" onClick={() => resolve('pass')} disabled={passesLeft <= 0}>
                  ↷ Pasa ({passesLeft}) <kbd>Espacio</kbd>
                </button>
                <button className="btn bad" onClick={() => resolve('tabu')}>
                  🚫 {modo === MODOS.mimica ? 'Hablaron' : 'Tabú'} <kbd>X</kbd>
                </button>
                <button className="btn ghost" onClick={() => setPaused(true)}>
                  ⏸ <kbd>Esc</kbd>
                </button>
              </div>

              <AnimatePresence>
                {dato && (
                  <motion.div
                    key={dato.id}
                    className="de-dato glass"
                    initial={{ y: 80, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 80, opacity: 0 }}
                  >
                    💡 {dato.text}
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {paused && (
                  <motion.div className="pause-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <div className="display">⏸ Pausa</div>
                    <button className="btn big" onClick={() => setPaused(false)}>
                      ▶ Continuar <kbd>Esc</kbd>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.section>
          )}

          {phase === 'timeup' && (
            <Screen key={`timeup-${turn}`} className="de-timeup">
              {turnOk.length > 0 && <Confetti count={90} />}
              <motion.div className="display de-timeup-title" variants={itemVariants}>
                {outOfCards ? '¡Se acabaron las tarjetas!' : '¡Tiempo!'}
              </motion.div>
              <motion.div className="de-timeup-score" variants={itemVariants}>
                {multi && <b>{score.names[team]}</b>} adivinó <b>{turnOk.length}</b> · {turnPoints >= 0 ? '+' : ''}
                {turnPoints} puntos
              </motion.div>
              <motion.ul className="de-log" variants={itemVariants}>
                {log.map((l, i) => (
                  <li key={i} className={`r-${l.r}`}>
                    {l.r === 'ok' ? '✓' : l.r === 'tabu' ? '🚫' : '↷'} {l.t.palabra}
                  </li>
                ))}
                {log.length === 0 && <li className="r-pass">Sin tarjetas jugadas</li>}
              </motion.ul>
              <motion.div variants={itemVariants}>
                <button className="btn big" onClick={nextTurn}>
                  {outOfCards || turn + 1 >= totalTurns
                    ? '🏁 Ver resultados'
                    : multi
                      ? `▶ Turno de ${score.names[(turn + 1) % score.names.length]}`
                      : '▶ Siguiente ronda'}{' '}
                  <kbd>Enter</kbd>
                </button>
              </motion.div>
            </Screen>
          )}

          {phase === 'end' && (
            <FinalScreen
              key="end"
              score={score}
              homeHref={homeHref}
              onReplay={start}
              lines={[`${totalTurns} rondas jugadas`, `${config.tarjetas.length - deck.length} tarjetas usadas`]}
            />
          )}
        </AnimatePresence>
      </main>
      <BurstOverlay burst={burst} />
    </>
  );
}
