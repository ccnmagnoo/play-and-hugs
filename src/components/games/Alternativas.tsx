import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState } from 'react';
import { play } from '../../lib/sound';
import type { AlternativasConfig } from '../../lib/types';
import QuestionImage from '../common/QuestionImage';
import {
  BonusBadge,
  BurstOverlay,
  FinalScreen,
  StartScreen,
  TimerRing,
  TopBar,
  useBurst,
  useCountdown,
  useKeys,
  useScoreboard,
} from '../common/shared';

type Phase = 'start' | 'intro' | 'question' | 'end';
const LETTERS = ['A', 'B', 'C', 'D'];

export default function Alternativas({ config, homeHref }: { config: AlternativasConfig; homeHref: string }) {
  const qs = config.preguntas;
  const { tiempo_por_pregunta, comodin_5050, puntos_base, termina_al_fallar, rotar_equipos } = config.juego;
  const score = useScoreboard(config.equipos);
  const [phase, setPhase] = useState<Phase>('start');
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [hidden, setHidden] = useState<number[]>([]);
  const [used5050, setUsed5050] = useState(false);
  const [stats, setStats] = useState({ ok: 0, bad: 0 });
  const [failed, setFailed] = useState(false);
  const [burst, showBurst] = useBurst();
  const timers = useRef<number[]>([]);

  const q = qs[idx];
  const pointsFor = (i: number) => (qs[i].puntos ?? puntos_base * (i + 1)) * qs[i].bonus;
  const multi = score.names.length > 1;

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const showIntro = (i: number) => {
    clearTimers();
    setIdx(i);
    setSelected(null);
    setRevealed(false);
    setHidden([]);
    setPhase('intro');
    play('whoosh');
    later(() => setPhase('question'), 1500);
  };

  const start = () => {
    play('start');
    score.reset();
    setUsed5050(false);
    setStats({ ok: 0, bad: 0 });
    setFailed(false);
    showIntro(0);
  };

  const resolve = (choice: number | null) => {
    setRevealed(true);
    const ok = choice === q.correcta;
    setStats((s) => ({ ok: s.ok + (ok ? 1 : 0), bad: s.bad + (ok ? 0 : 1) }));
    if (ok) {
      const pts = pointsFor(idx);
      score.add(pts);
      if (q.bonus > 1) {
        play('bonus');
        showBurst({ kind: 'bonus', text: `¡BONUS x${q.bonus}!`, sub: `+${pts} puntos${multi ? ' · ' + score.names[score.active] : ''}` }, 1700);
      } else {
        play('correct');
        showBurst({ kind: 'ok', text: '¡Correcto!', sub: `+${pts} puntos${multi ? ' · ' + score.names[score.active] : ''}` }, 1300);
      }
    } else {
      play('wrong');
      showBurst({ kind: 'bad', text: choice === null ? '¡Tiempo!' : 'Incorrecto', sub: `Respuesta: ${LETTERS[q.correcta]}` }, 1400);
      if (termina_al_fallar) setFailed(true);
    }
  };

  const choose = (i: number) => {
    if (phase !== 'question' || selected !== null || revealed || hidden.includes(i) || i >= q.alternativas.length) return;
    setSelected(i);
    play('lock');
    later(() => resolve(i), 1700);
  };

  const onTimeout = () => {
    if (selected === null && !revealed) resolve(null);
  };
  const left = useCountdown(tiempo_por_pregunta, phase === 'question' && selected === null && !revealed, onTimeout, idx);

  const next = () => {
    if (!revealed) return;
    play('click');
    if (failed || idx + 1 >= qs.length) {
      clearTimers();
      setPhase('end');
      return;
    }
    if (rotar_equipos && multi) score.nextTeam();
    showIntro(idx + 1);
  };

  const fiftyFifty = () => {
    if (used5050 || selected !== null || revealed || q.alternativas.length < 3) return;
    const wrong = q.alternativas.map((_, i) => i).filter((i) => i !== q.correcta);
    const keep = wrong[Math.floor(Math.random() * wrong.length)];
    setHidden(wrong.filter((i) => i !== keep).slice(0, q.alternativas.length - 2));
    setUsed5050(true);
    play('lifeline');
  };

  useKeys(
    phase === 'question'
      ? {
          '1': () => choose(0),
          '2': () => choose(1),
          '3': () => choose(2),
          '4': () => choose(3),
          a: () => choose(0),
          b: () => choose(1),
          c: () => choose(2),
          d: () => choose(3),
          Enter: next,
          ArrowRight: next,
          h: comodin_5050 ? fiftyFifty : undefined,
        }
      : {},
  );

  const ladder = (
    <ol className="ladder glass">
      {qs
        .map((_, i) => i)
        .reverse()
        .map((i) => (
          <li key={i} className={`${i === idx ? 'current' : ''} ${i < idx ? 'done' : ''} ${qs[i].bonus > 1 ? 'is-bonus' : ''}`}>
            <span className="ladder-n">{i + 1}</span>
            <span className="ladder-pts">
              {pointsFor(i)}
              {qs[i].bonus > 1 && <em> ★x{qs[i].bonus}</em>}
            </span>
          </li>
        ))}
    </ol>
  );

  return (
    <>
      <TopBar
        config={config}
        homeHref={homeHref}
        score={score}
        showScore={phase !== 'start'}
        extra={
          (phase === 'question' || phase === 'intro') && (
            <div className="progress-dots">
              {qs.map((_, i) => (
                <span key={i} className={i < idx ? 'done' : i === idx ? 'current' : ''} />
              ))}
            </div>
          )
        }
      />
      <main className="stage-content">
        <AnimatePresence mode="wait">
          {phase === 'start' && (
            <StartScreen key="start" config={config} emoji="🏆" onStart={start} stats={`${qs.length} preguntas · 4 alternativas`} />
          )}

          {phase === 'intro' && (
            <motion.section
              key={`intro-${idx}`}
              className="screen q-intro"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.4, filter: 'blur(10px)', transition: { duration: 0.3 } }}
            >
              <motion.div
                className="q-intro-num display"
                initial={{ scale: 3, opacity: 0, rotate: -15 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 14 }}
              >
                Pregunta {idx + 1}
              </motion.div>
              <motion.div
                className="q-intro-pts"
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                por <b>{pointsFor(idx)}</b> puntos {q.bonus > 1 && <BonusBadge bonus={q.bonus} />}
                {multi && (
                  <div className="q-intro-team">
                    Responde: <b>{score.names[score.active]}</b>
                  </div>
                )}
              </motion.div>
            </motion.section>
          )}

          {phase === 'question' && (
            <motion.section
              key={`q-${idx}`}
              className="screen alt-screen"
              initial="initial"
              animate="animate"
              exit="exit"
              variants={{
                initial: { opacity: 0 },
                animate: { opacity: 1, transition: { staggerChildren: 0.09 } },
                exit: { opacity: 0, y: -50, filter: 'blur(10px)', transition: { duration: 0.35 } },
              }}
            >
              <div className="alt-main">
                <div className="alt-top">
                  <motion.div
                    variants={{ initial: { scale: 0, rotate: -90 }, animate: { scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 160, damping: 14 } } }}
                  >
                    <QuestionImage src={q.imagen} size="min(30vh, 22vw)" fallback="❓" />
                  </motion.div>
                  <motion.div
                    className="alt-question glass"
                    variants={{ initial: { x: 80, opacity: 0 }, animate: { x: 0, opacity: 1, transition: { type: 'spring', stiffness: 160, damping: 18 } } }}
                  >
                    <div className="alt-q-head">
                      <span>Pregunta {idx + 1} de {qs.length}</span>
                      <BonusBadge bonus={q.bonus} />
                    </div>
                    <p>{q.pregunta}</p>
                    {revealed && q.explicacion && (
                      <motion.div className="alt-expl" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}>
                        💡 {q.explicacion}
                      </motion.div>
                    )}
                  </motion.div>
                </div>

                <div className={`answers n${q.alternativas.length}`}>
                  {q.alternativas.map((a, i) => {
                    const isHidden = hidden.includes(i);
                    let cls = '';
                    if (selected === i && !revealed) cls = 'locked';
                    if (revealed && i === q.correcta) cls = 'correct';
                    else if (revealed && selected === i) cls = 'wrong';
                    else if (revealed) cls = 'dim';
                    return (
                      <motion.button
                        key={i}
                        className={`answer ${cls} ${isHidden ? 'hidden' : ''}`}
                        onClick={() => choose(i)}
                        disabled={isHidden || revealed || selected !== null}
                        variants={{
                          initial: { y: 60, opacity: 0, scale: 0.8 },
                          animate: { y: 0, opacity: isHidden ? 0.15 : 1, scale: 1, transition: { type: 'spring', stiffness: 220, damping: 18 } },
                        }}
                        whileHover={!revealed && selected === null && !isHidden ? { scale: 1.03, y: -3 } : undefined}
                      >
                        <span className="answer-letter">{LETTERS[i]}</span>
                        <span className="answer-text">{isHidden ? '' : a}</span>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="alt-controls">
                  {tiempo_por_pregunta > 0 && !revealed && <TimerRing left={left} total={tiempo_por_pregunta} />}
                  {comodin_5050 && (
                    <button className="btn ghost lifeline" onClick={fiftyFifty} disabled={used5050 || selected !== null || revealed}>
                      50:50 <kbd>H</kbd>
                    </button>
                  )}
                  <AnimatePresence>
                    {revealed && (
                      <motion.button
                        className="btn big"
                        onClick={next}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.6, type: 'spring' }}
                      >
                        {failed || idx + 1 >= qs.length ? '🏁 Ver resultados' : 'Siguiente ▶'} <kbd>Enter</kbd>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              <motion.aside className="alt-side" variants={{ initial: { x: 100, opacity: 0 }, animate: { x: 0, opacity: 1 } }}>
                {ladder}
              </motion.aside>
            </motion.section>
          )}

          {phase === 'end' && (
            <FinalScreen
              key="end"
              score={score}
              homeHref={homeHref}
              onReplay={start}
              lines={[`✓ ${stats.ok} correctas`, `✗ ${stats.bad} incorrectas`, `${qs.length} preguntas`]}
            />
          )}
        </AnimatePresence>
      </main>
      <BurstOverlay burst={burst} />
    </>
  );
}
