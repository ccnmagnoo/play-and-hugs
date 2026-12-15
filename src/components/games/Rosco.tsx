import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useMemo, useRef, useState } from 'react';
import { play } from '../../lib/sound';
import type { RoscoConfig } from '../../lib/types';
import CoinImage from '../common/CoinImage';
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

type Status = 'pending' | 'ok' | 'bad' | 'passed';
type Phase = 'start' | 'play' | 'end';

export default function Rosco({ config, homeHref }: { config: RoscoConfig; homeHref: string }) {
  const qs = config.preguntas;
  const { tiempo_total, puntos_por_acierto, penalizacion } = config.juego;
  const score = useScoreboard(config.equipos);
  const [phase, setPhase] = useState<Phase>('start');
  const [status, setStatus] = useState<Status[]>(() => qs.map(() => 'pending'));
  const [current, setCurrent] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [lap, setLap] = useState(1);
  const [round, setRound] = useState(0);
  const [burst, showBurst] = useBurst();
  const busy = useRef(false);

  const finish = useCallback(() => {
    setPhase('end');
  }, []);

  const left = useCountdown(tiempo_total, phase === 'play' && !paused, finish, round);

  const start = () => {
    play('start');
    score.reset();
    setStatus(qs.map(() => 'pending'));
    setCurrent(0);
    setRevealed(false);
    setPaused(false);
    setLap(1);
    setRound((r) => r + 1);
    busy.current = false;
    setPhase('play');
  };

  const advance = (next: Status[]) => {
    const n = qs.length;
    for (let k = 1; k <= n; k++) {
      const idx = (current + k) % n;
      if (next[idx] === 'pending' || next[idx] === 'passed') {
        if (idx <= current) setLap((l) => l + 1);
        setCurrent(idx);
        setRevealed(false);
        return;
      }
    }
    setTimeout(finish, 900);
  };

  const mark = (s: Exclude<Status, 'pending'>) => {
    if (phase !== 'play' || paused || busy.current) return;
    busy.current = true;
    const q = qs[current];
    const next = [...status];
    next[current] = s;
    setStatus(next);
    if (s !== 'passed') setRevealed(true);
    if (s === 'ok') {
      const pts = puntos_por_acierto * q.bonus;
      score.add(pts);
      if (q.bonus > 1) {
        play('bonus');
        showBurst({ kind: 'bonus', text: `¡BONUS x${q.bonus}!`, sub: `+${pts} puntos` }, 1600);
      } else {
        play('correct');
        showBurst({ kind: 'ok', text: '¡Correcto!', sub: `+${pts}` }, 1000);
      }
    } else if (s === 'bad') {
      play('wrong');
      if (penalizacion) score.add(-penalizacion);
      showBurst({ kind: 'bad', text: '¡Uy!', sub: `Era: ${q.respuesta}` }, 1700);
    } else {
      play('pass');
      showBurst({ kind: 'pass', text: '¡Pasa!', sub: 'Volveremos a esta letra' }, 900);
    }
    setTimeout(() => {
      busy.current = false;
      advance(next);
    }, s === 'passed' ? 500 : 900);
  };

  const reveal = () => {
    if (phase !== 'play') return;
    play('reveal');
    setRevealed((r) => !r);
  };

  useKeys(
    phase === 'play'
      ? {
          Enter: () => mark('ok'),
          x: () => mark('bad'),
          Backspace: () => mark('bad'),
          ' ': () => mark('passed'),
          p: () => mark('passed'),
          r: reveal,
          Escape: () => setPaused((p) => !p),
        }
      : {},
  );

  const counts = useMemo(
    () => ({
      ok: status.filter((s) => s === 'ok').length,
      bad: status.filter((s) => s === 'bad').length,
      left: status.filter((s) => s === 'pending' || s === 'passed').length,
    }),
    [status],
  );

  const q = qs[current];

  return (
    <>
      <TopBar
        config={config}
        homeHref={homeHref}
        score={score}
        showScore={phase !== 'start'}
        extra={
          phase === 'play' && (
            <div className='rosco-counters'>
              <span className='c-ok'>✓ {counts.ok}</span>
              <span className='c-bad'>✗ {counts.bad}</span>
              <span className='c-left'>● {counts.left}</span>
              {lap > 1 && <span className='c-lap'>Vuelta {lap}</span>}
            </div>
          )
        }
      />
      <main className='stage-content'>
        <AnimatePresence mode='wait'>
          {phase === 'start' && (
            <StartScreen
              key='start'
              config={config}
              emoji='♻️'
              onStart={start}
              stats={`${qs.length} letras${tiempo_total ? ` · ${Math.round(tiempo_total / 60)} min` : ''}`}
            />
          )}

          {phase === 'play' && (
            <motion.section
              key={`play-${round}`}
              className='screen rosco-screen'
              initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
              animate={{
                opacity: 1,
                scale: 1,
                rotate: 0,
                transition: { type: 'spring', stiffness: 120, damping: 16 },
              }}
              exit={{ opacity: 0, scale: 1.2, filter: 'blur(12px)' }}
            >
              <div className='rosco-wheel'>
                {qs.map((item, i) => {
                  const angle = (i / qs.length) * Math.PI * 2 - Math.PI / 2;
                  const st = status[i];
                  const isCur = i === current;
                  return (
                    <motion.div
                      key={i}
                      className={`letter ${st} ${isCur ? 'current' : ''}`}
                      style={{
                        left: `${50 + Math.cos(angle) * 44}%`,
                        top: `${50 + Math.sin(angle) * 44}%`,
                      }}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: isCur ? 1.35 : 1, opacity: 1 }}
                      transition={{
                        delay: phase === 'play' && round ? 0 : i * 0.03,
                        type: 'spring',
                        stiffness: 300,
                        damping: 15,
                      }}
                    >
                      {item.letra}
                      {item.bonus > 1 && (
                        <span className='letter-bonus'>x{item.bonus}</span>
                      )}
                    </motion.div>
                  );
                })}
                <div className='rosco-center'>
                  <AnimatePresence mode='wait'>
                    <motion.div
                      key={current}
                      initial={{ scale: 0, rotate: -180, opacity: 0 }}
                      animate={{ scale: 1, rotate: 0, opacity: 1 }}
                      exit={{ scale: 0, rotate: 180, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                    >
                      <CoinImage
                        src={q.imagen}
                        revealed={revealed}
                        size='min(36vh, 24vw)'
                        fallback={q.letra}
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <div className='rosco-panel'>
                <AnimatePresence mode='wait'>
                  <motion.div
                    key={current}
                    className='rosco-card glass'
                    initial={{ x: 120, opacity: 0, rotateY: -30 }}
                    animate={{ x: 0, opacity: 1, rotateY: 0 }}
                    exit={{ x: -120, opacity: 0, rotateY: 30 }}
                    transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                  >
                    <div className='rosco-card-head'>
                      <span className='big-letter display'>{q.letra}</span>
                      <span className='rosco-mode'>
                        {q.modo === 'empieza' ? 'Empieza con' : 'Contiene la'}{' '}
                        <b>{q.letra}</b>
                      </span>
                      <BonusBadge bonus={q.bonus} />
                      {status[current] === 'passed' && (
                        <span className='tag-passed'>Pasada</span>
                      )}
                    </div>
                    <p className='rosco-question'>{q.pregunta}</p>
                    <div className='rosco-answer-slot'>
                      <AnimatePresence mode='wait'>
                        {revealed ? (
                          <motion.div
                            key='ans'
                            className='rosco-answer display'
                            initial={{ rotateX: 90, opacity: 0 }}
                            animate={{ rotateX: 0, opacity: 1 }}
                            exit={{ rotateX: -90, opacity: 0 }}
                          >
                            {q.respuesta}
                          </motion.div>
                        ) : (
                          <motion.button
                            key='btn'
                            className='reveal-btn'
                            onClick={reveal}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                          >
                            👁 Ver respuesta <kbd>R</kbd>
                          </motion.button>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className='rosco-actions'>
                  <button className='btn ok' onClick={() => mark('ok')}>
                    ✓ Acierto <kbd>Enter</kbd>
                  </button>
                  <button className='btn pass' onClick={() => mark('passed')}>
                    ↷ Pasa <kbd>Espacio</kbd>
                  </button>
                  <button className='btn bad' onClick={() => mark('bad')}>
                    ✗ Error <kbd>X</kbd>
                  </button>
                </div>
                <div className='rosco-footer'>
                  {tiempo_total > 0 && (
                    <TimerRing left={left} total={tiempo_total} size={92} />
                  )}
                  {tiempo_total > 0 && (
                    <button className='btn ghost' onClick={() => setPaused((p) => !p)}>
                      {paused ? '▶ Reanudar' : '⏸ Pausa'}
                    </button>
                  )}
                  <button className='btn ghost' onClick={finish}>
                    ⏹ Terminar
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {paused && (
                  <motion.div
                    className='pause-overlay'
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className='display'>⏸ Pausa</div>
                    <button className='btn big' onClick={() => setPaused(false)}>
                      ▶ Continuar
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.section>
          )}

          {phase === 'end' && (
            <FinalScreen
              key='end'
              score={score}
              homeHref={homeHref}
              onReplay={start}
              lines={[
                `✓ ${counts.ok} aciertos`,
                `✗ ${counts.bad} errores`,
                `● ${counts.left} sin responder`,
              ]}
            />
          )}
        </AnimatePresence>
      </main>
      <BurstOverlay burst={burst} />
    </>
  );
}
