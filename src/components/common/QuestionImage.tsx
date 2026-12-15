import { useEffect, useState } from 'react';

interface Props {
  src?: string;
  size?: string;
  fallback?: string;
}

/** Imagen de referencia circular: object-fit: cover + border-radius: 1000px */
export default function QuestionImage({ src, size = 'min(34vh, 30vw)', fallback = '💡' }: Props) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <div className="q-image" style={{ width: size }}>
      {src && !failed ? (
        <img
          src={src}
          alt=""
          style={{ objectFit: 'cover', borderRadius: '1000px' }}
          onError={() => setFailed(true)}
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="q-image-fallback" style={{ fontSize: `calc(${size} * 0.4)` }}>
          {fallback}
        </div>
      )}
    </div>
  );
}
