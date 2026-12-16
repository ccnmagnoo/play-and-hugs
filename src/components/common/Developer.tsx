import dev from '../../assets/dev.jpg';

interface DeveloperProps {
  name: string;
  email: string;
  /** Texto bajo el nombre */
  rol?: string;
  /** Usuario de GitHub */
  github?: string;
}

const css = `
.dev-card {
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  margin-top: 1rem;
  padding: 0.4rem 0.5rem 0.4rem 0.4rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.25);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: #fff;
  text-align: left;
  animation: dev-in 0.6s 0.3s both cubic-bezier(0.2, 0.9, 0.3, 1.3);
}
.dev-avatar {
  position: relative;
  flex: none;
  width: 48px;
  height: 48px;
  padding: 3px;
  border-radius: 50%;
  background: conic-gradient(from 200deg, #facc15, #22c55e, #38bdf8, #facc15);
}
.dev-avatar img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 2px solid #fff;
  object-fit: cover;
  object-position: 50% 30%;
}
.dev-avatar::after {
  content: '⚡';
  position: absolute;
  right: -4px;
  bottom: -4px;
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #facc15;
  border: 2px solid #fff;
  font-size: 11px;
}
.dev-text { display: flex; flex-direction: column; line-height: 1.15; padding-right: 0.2rem; }
.dev-label { font-size: 0.5rem; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.75; }
.dev-name { margin: 0; font-size: 1rem; font-weight: 800; }
.dev-rol { font-size: 0.78rem; opacity: 0.85; }
.dev-links { display: flex; gap: 0.3rem; }
.dev-links a {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  color: #1e293b;
  transition: transform 0.15s, background 0.15s;
}
.dev-links a:hover, .dev-links a:focus-visible { transform: translateY(-2px) scale(1.08); background: #facc15; }
.dev-links svg { width: 17px; height: 17px; }
@keyframes dev-in { from { opacity: 0; transform: translateY(10px) scale(0.95); } }
@media (prefers-reduced-motion: reduce) { .dev-card { animation: none; } }
`;

export default function Developer({ name, email, rol = 'Desarrollo y diseño', github = 'ccnmagnoo' }: DeveloperProps) {
  return (
    <>
      <style>{css}</style>
      <article className="dev-card">
        <span className="dev-avatar">
          <img src={dev.src} alt={`Foto de ${name}`} width={42} height={42} loading="lazy" />
        </span>
        <span className="dev-text">
          <span className="dev-label">Hecho por</span>
          <h2 className="dev-name">{name}</h2>
          <span className="dev-rol">{rol}</span>
        </span>
        <span className="dev-links">
          <a href={`https://github.com/${github}`} target="_blank" rel="noopener noreferrer" aria-label={`GitHub de ${name}`} title="GitHub">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
            </svg>
          </a>
          <a href={`mailto:${email}`} aria-label={`Escribir a ${name}`} title={email}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2.5" />
              <path d="m4 7 8 6 8-6" />
            </svg>
          </a>
        </span>
      </article>
    </>
  );
}
