import { useEffect } from 'react';
import type { GameConfig } from '../lib/types';
import { isMuted, setMuted, stopMusic, unlockAudio } from '../lib/sound';
import Background from './common/Background';
import { toggleFullscreen } from './common/shared';
import Rosco from './games/Rosco';
import Alternativas from './games/Alternativas';
import PasaLaBola from './games/PasaLaBola';
import DeEspaldas from './games/DeEspaldas';
import MePongoDePie from './games/MePongoDePie';
import './games/games.css';

export default function GameApp({ config, homeHref }: { config: GameConfig; homeHref: string }) {
  useEffect(() => {
    const unlock = () => {
      unlockAudio();
      // Quita el foco del botón clicado para que Enter/Espacio no lo vuelvan a activar
      setTimeout(() => (document.activeElement as HTMLElement | null)?.blur?.(), 0);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
      if (e.key === 'm' || e.key === 'M') setMuted(!isMuted());
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('keydown', onKey);
      stopMusic(0);
    };
  }, []);

  const { tema } = config;
  const style = {
    '--accent': tema.acento,
    '--c1': tema.primario,
    '--c2': tema.secundario,
  } as React.CSSProperties;

  return (
    <div className={`stage game-${config.tipo}`} style={style}>
      <Background tema={tema} />
      {config.tipo === 'rosco' && <Rosco config={config} homeHref={homeHref} />}
      {config.tipo === 'alternativas' && <Alternativas config={config} homeHref={homeHref} />}
      {config.tipo === 'pasa-la-bola' && <PasaLaBola config={config} homeHref={homeHref} />}
      {config.tipo === 'de-espaldas' && <DeEspaldas config={config} homeHref={homeHref} />}
      {config.tipo === 'me-pongo-de-pie' && <MePongoDePie config={config} homeHref={homeHref} />}
    </div>
  );
}
