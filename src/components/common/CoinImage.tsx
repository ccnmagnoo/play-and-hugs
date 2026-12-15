import { motion } from 'framer-motion';
import QuestionImage from './QuestionImage';

interface Props {
  src?: string;
  revealed: boolean;
  size: string;
  /** Lo que se muestra si la pregunta no tiene imagen (o si no carga). */
  fallback?: string;
}

/**
 * Moneda de dos caras: muestra una interrogación mientras se responde y,
 * al revelar el resultado, gira como moneda (2 vueltas y media) hasta mostrar la imagen.
 * Sin imagen, se comporta como una QuestionImage normal.
 */
export default function CoinImage({ src, revealed, size, fallback = '❓' }: Props) {
  if (!src) return <QuestionImage size={size} fallback={fallback} />;
  return (
    <div className="coin" style={{ width: size }}>
      <motion.div
        className="coin-inner"
        initial={false}
        animate={{ rotateY: revealed ? 900 : 0, scale: revealed ? [1, 1.15, 1] : 1 }}
        transition={{ duration: revealed ? 1.4 : 0, ease: [0.25, 0.8, 0.3, 1] }}
      >
        <div className="coin-face">
          <QuestionImage size={size} fallback="❓" />
        </div>
        <div className="coin-face back">
          <QuestionImage src={src} size={size} fallback={fallback} />
        </div>
      </motion.div>
    </div>
  );
}
