import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'smol-toml';
import type {
  AlternativasConfig,
  AlternativasQuestion,
  BaseConfig,
  Bonus,
  DeEspaldasConfig,
  EncuestaConfig,
  InicioEncuesta,
  PreguntaEncuesta,
  RespuestaEncuesta,
  AccionPie,
  Afirmacion,
  MePongoDePieConfig,
  ModoEspaldas,
  Tarjeta,
  GameConfig,
  GameType,
  PasaBolaConfig,
  PasaBolaQuestion,
  RoscoConfig,
  RoscoQuestion,
  Tema,
} from './types';

/**
 * Cada archivo .toml dentro de /config se convierte en un juego.
 * Vite los incluye como texto en tiempo de compilación (y recarga en caliente en `astro dev`).
 */
const files = import.meta.glob('/config/*.toml', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

type Raw = Record<string, unknown>;

class ConfigError extends Error {
  constructor(file: string, msg: string) {
    super(`[config/${file}] ${msg}`);
  }
}

const TYPE_ALIASES: Record<string, GameType> = {
  rosco: 'rosco',
  abecedario: 'rosco',
  pasapalabra: 'rosco',
  alternativas: 'alternativas',
  millonario: 'alternativas',
  'quien-quiere-ser-millonario': 'alternativas',
  'pasa-la-bola': 'pasa-la-bola',
  'pasa-la-pelota': 'pasa-la-bola',
  'pasa-pelota': 'pasa-la-bola',
  pasabola: 'pasa-la-bola',
  'de-espaldas': 'de-espaldas',
  espaldas: 'de-espaldas',
  tabu: 'de-espaldas',
  'me-pongo-de-pie': 'me-pongo-de-pie',
  'ponte-de-pie': 'me-pongo-de-pie',
  'de-pie': 'me-pongo-de-pie',
  encuesta: 'encuesta',
  'que-dice-la-gente': 'encuesta',
};

const DEFAULT_THEMES: Record<GameType, Omit<Tema, 'fondo'>> = {
  rosco: { primario: '#1d4ed8', secundario: '#7c3aed', acento: '#facc15', iconos: true },
  alternativas: { primario: '#0f766e', secundario: '#1e3a8a', acento: '#f97316', iconos: true },
  'pasa-la-bola': { primario: '#db2777', secundario: '#f59e0b', acento: '#22d3ee', iconos: true },
  'de-espaldas': { primario: '#ea580c', secundario: '#be123c', acento: '#a3e635', iconos: true },
  'me-pongo-de-pie': { primario: '#0891b2', secundario: '#16a34a', acento: '#fde047', iconos: true },
  encuesta: { primario: '#1e40af', secundario: '#9333ea', acento: '#fbbf24', iconos: true },
};

const str = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined;
const num = (v: unknown, def: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : def;
const bool = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);
const strArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : str(v) ? [str(v)!] : [];
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {});

function bonus(v: unknown): Bonus {
  const n = Number(v);
  return n === 2 || n === 3 ? n : 1;
}

/** Lee una lista [[...]] del TOML (preguntas, tarjetas, afirmaciones). */
function questions(file: string, raw: Raw, key = 'preguntas'): Raw[] {
  const q = raw[key];
  if (!Array.isArray(q) || q.length === 0) {
    throw new ConfigError(file, `Debe definir al menos un elemento con [[${key}]].`);
  }
  return q.map(obj);
}

function required(file: string, q: Raw, key: string, i: number): string {
  const v = str(q[key]);
  if (!v) throw new ConfigError(file, `La pregunta #${i + 1} no tiene "${key}".`);
  return v;
}

/** Acepta 1-4 (base 1), "A"-"D", o el texto exacto de la alternativa. */
function correctIndex(file: string, v: unknown, alts: string[], i: number): number {
  if (typeof v === 'number' && v >= 1 && v <= alts.length) return v - 1;
  if (typeof v === 'string') {
    const s = v.trim();
    if (/^[a-z]$/i.test(s)) {
      const idx = s.toUpperCase().charCodeAt(0) - 65;
      if (idx >= 0 && idx < alts.length) return idx;
    }
    const byText = alts.findIndex((a) => a.toLowerCase() === s.toLowerCase());
    if (byText >= 0) return byText;
  }
  throw new ConfigError(
    file,
    `La pregunta #${i + 1} tiene "correcta" inválida. Use 1-${alts.length}, una letra (A-D) o el texto exacto.`,
  );
}

function parseBase(file: string, raw: Raw): BaseConfig {
  const tipoRaw = (str(raw.tipo) ?? '').toLowerCase().replace(/\s+/g, '-');
  const tipo = TYPE_ALIASES[tipoRaw];
  if (!tipo) {
    throw new ConfigError(
      file,
      `"tipo" debe ser "rosco", "alternativas", "pasa-la-bola", "de-espaldas", "me-pongo-de-pie" o "encuesta" (recibido: "${raw.tipo ?? ''}").`,
    );
  }
  const titulo = str(raw.titulo);
  if (!titulo) throw new ConfigError(file, 'Falta "titulo".');

  const t = obj(raw.tema);
  const def = DEFAULT_THEMES[tipo];
  const slug = file
    .replace(/\.toml$/i, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return {
    slug,
    archivo: file,
    tipo,
    titulo,
    subtitulo: str(raw.subtitulo),
    descripcion: str(raw.descripcion),
    logos: strArr(raw.logos),
    instrucciones: strArr(raw.instrucciones),
    equipos: strArr(raw.equipos),
    orden: num(raw.orden, 100),
    tema: {
      primario: str(t.primario) ?? def.primario,
      secundario: str(t.secundario) ?? def.secundario,
      acento: str(t.acento) ?? def.acento,
      fondo: str(t.fondo),
      iconos: bool(t.iconos, def.iconos),
    },
  };
}

function parseRosco(file: string, base: BaseConfig, raw: Raw): RoscoConfig {
  const j = obj(raw.juego);
  const preguntas: RoscoQuestion[] = questions(file, raw).map((q, i) => {
    const letra = required(file, q, 'letra', i).toUpperCase();
    const modo = (str(q.modo) ?? 'empieza').toLowerCase();
    return {
      letra,
      modo: modo.startsWith('cont') ? 'contiene' : 'empieza',
      pregunta: required(file, q, 'pregunta', i),
      respuesta: required(file, q, 'respuesta', i),
      imagen: str(q.imagen),
      bonus: bonus(q.bonus),
    };
  });
  return {
    ...base,
    tipo: 'rosco',
    juego: {
      tiempo_total: Math.max(0, num(j.tiempo_total, 0)),
      puntos_por_acierto: num(j.puntos_por_acierto, 10),
      penalizacion: Math.max(0, num(j.penalizacion, 0)),
    },
    preguntas,
  };
}

function parseAlternativas(file: string, base: BaseConfig, raw: Raw): AlternativasConfig {
  const j = obj(raw.juego);
  const preguntas: AlternativasQuestion[] = questions(file, raw).map((q, i) => {
    const alternativas = strArr(q.alternativas);
    if (alternativas.length < 2 || alternativas.length > 4) {
      throw new ConfigError(file, `La pregunta #${i + 1} debe tener entre 2 y 4 alternativas.`);
    }
    return {
      pregunta: required(file, q, 'pregunta', i),
      alternativas,
      correcta: correctIndex(file, q.correcta, alternativas, i),
      imagen: str(q.imagen),
      puntos: typeof q.puntos === 'number' ? q.puntos : undefined,
      explicacion: str(q.explicacion),
      bonus: bonus(q.bonus),
    };
  });
  return {
    ...base,
    tipo: 'alternativas',
    juego: {
      tiempo_por_pregunta: Math.max(0, num(j.tiempo_por_pregunta, 30)),
      comodin_5050: bool(j.comodin_5050, true),
      puntos_base: num(j.puntos_base, 100),
      termina_al_fallar: bool(j.termina_al_fallar, false),
      rotar_equipos: bool(j.rotar_equipos, true),
    },
    preguntas,
  };
}

const AUDIO_EXT = /\.(mp3|ogg|oga|wav|m4a|aac|webm|opus|flac)$/i;
const AUDIO_DIR = join(process.cwd(), 'public', 'audio');
const isUrl = (s: string) => /^(https?:)?\/\//i.test(s) || s.startsWith('/') || s.startsWith('data:');
const publicUrl = (rel: string) =>
  import.meta.env.BASE_URL.replace(/\/?$/, '/') + 'audio/' + rel.split('/').map(encodeURIComponent).join('/');

/** Lista los audios de public/audio (o de una subcarpeta), en orden alfabético. */
function audioFolder(file: string, sub = ''): string[] {
  const dir = join(AUDIO_DIR, sub);
  if (!existsSync(dir)) {
    if (sub) throw new ConfigError(file, `No existe la carpeta public/audio/${sub}`);
    return [];
  }
  return readdirSync(dir)
    .filter((f) => AUDIO_EXT.test(f) && statSync(join(dir, f)).isFile())
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
    .map((f) => publicUrl(sub ? `${sub.replace(/\/$/, '')}/${f}` : f));
}

/**
 * musica (en [juego]):
 *  - omitido            → todos los audios de public/audio
 *  - "ninos/"           → todos los audios de public/audio/ninos/
 *  - "a.mp3" o ["a.mp3", "b.mp3", "https://..."] → solo esos (nombres dentro de public/audio, o URLs)
 *  - "sintetizada"      → música generada (sin archivos)
 */
function resolveMusic(file: string, v: unknown): string[] {
  const list = strArr(v);
  if (list.length === 0) return audioFolder(file);
  if (list.length === 1 && /^(sintetizada|sintetica|generada|ninguna)$/i.test(list[0])) return [];
  return list.flatMap((m) => {
    if (isUrl(m)) return [m];
    if (m.endsWith('/')) return audioFolder(file, m);
    if (!existsSync(join(AUDIO_DIR, m))) {
      throw new ConfigError(file, `No se encontró el audio "public/audio/${m}".`);
    }
    return [publicUrl(m)];
  });
}

function parsePasaBola(file: string, base: BaseConfig, raw: Raw): PasaBolaConfig {
  const j = obj(raw.juego);
  const min = Math.max(3, num(j.min_segundos, 15));
  const max = Math.max(min, num(j.max_segundos, 35));
  const preguntas: PasaBolaQuestion[] = questions(file, raw).map((q, i) => {
    const alternativas = strArr(q.alternativas);
    const hasAlts = alternativas.length >= 2;
    return {
      pregunta: required(file, q, 'pregunta', i),
      respuesta: str(q.respuesta),
      alternativas: hasAlts ? alternativas : undefined,
      correcta:
        hasAlts && q.correcta !== undefined
          ? correctIndex(file, q.correcta, alternativas, i)
          : undefined,
      imagen: str(q.imagen),
      bonus: bonus(q.bonus),
    };
  });
  return {
    ...base,
    tipo: 'pasa-la-bola',
    juego: {
      musica: resolveMusic(file, j.musica),
      orden_musica: (str(j.orden_musica) ?? '').toLowerCase().startsWith('alea') ? 'aleatorio' : 'rotar',
      volumen_musica: Math.min(1, Math.max(0, num(j.volumen_musica, 0.7))),
      min_segundos: min,
      max_segundos: max,
      puntos_por_acierto: num(j.puntos_por_acierto, 10),
      aleatorio: bool(j.aleatorio, true),
      tiempo_respuesta: Math.max(0, num(j.tiempo_respuesta, 0)),
    },
    preguntas,
  };
}

function modoEspaldas(v: unknown, def: ModoEspaldas): ModoEspaldas {
  const m = (str(v) ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-');
  if (m.startsWith('mim')) return 'mimica';
  if (m.startsWith('una') || m === 'palabra') return 'una-palabra';
  if (m.startsWith('desc')) return 'describir';
  return def;
}

function parseDeEspaldas(file: string, base: BaseConfig, raw: Raw): DeEspaldasConfig {
  const j = obj(raw.juego);
  const modo = modoEspaldas(j.modo, 'describir');
  const list = questions(file, raw, 'tarjetas');
  const tarjetas: Tarjeta[] = list.map((t, i) => {
    const palabra = str(t.palabra);
    if (!palabra) throw new ConfigError(file, `La tarjeta #${i + 1} no tiene "palabra".`);
    return {
      palabra,
      imagen: str(t.imagen),
      prohibidas: strArr(t.prohibidas),
      dato: str(t.dato),
      modo: modoEspaldas(t.modo, modo),
      bonus: bonus(t.bonus),
    };
  });
  return {
    ...base,
    tipo: 'de-espaldas',
    juego: {
      segundos_por_ronda: Math.max(10, num(j.segundos_por_ronda, 60)),
      modo,
      puntos_por_acierto: num(j.puntos_por_acierto, 10),
      penalizacion_tabu: Math.max(0, num(j.penalizacion_tabu, 5)),
      pasadas_por_ronda: Math.max(0, num(j.pasadas_por_ronda, 3)),
      rondas_por_equipo: Math.max(1, Math.round(num(j.rondas_por_equipo, 1))),
      aleatorio: bool(j.aleatorio, true),
    },
    tarjetas,
  };
}

function accionPie(v: unknown): AccionPie {
  const a = (str(v) ?? '').toLowerCase();
  if (a.includes('mano')) return 'levantar-mano';
  if (a.startsWith('mov')) return 'moverse';
  return 'pararse';
}

function parseMePongoDePie(file: string, base: BaseConfig, raw: Raw): MePongoDePieConfig {
  const j = obj(raw.juego);
  const cortesRaw = Array.isArray(j.cortes) ? j.cortes.map(Number) : [25, 50, 75];
  const cortes = [...new Set(cortesRaw.filter((n) => Number.isFinite(n) && n > 0 && n < 100))].sort((a, b) => a - b);
  if (cortes.length === 0 || cortes.length > 5) {
    throw new ConfigError(file, '"cortes" debe tener entre 1 y 5 porcentajes entre 1 y 99, ej. [25, 50, 75].');
  }
  const afirmaciones: Afirmacion[] = questions(file, raw, 'afirmaciones').map((a, i) => ({
    texto: required(file, a, 'texto', i),
    imagen: str(a.imagen),
    categoria: str(a.categoria),
    dato: str(a.dato),
    bonus: bonus(a.bonus),
  }));
  return {
    ...base,
    tipo: 'me-pongo-de-pie',
    juego: {
      accion: accionPie(j.accion),
      participantes: Math.max(0, Math.round(num(j.participantes, 0))),
      prediccion: bool(j.prediccion, true),
      cortes,
      puntos_por_acierto: num(j.puntos_por_acierto, 10),
      resumen_final: bool(j.resumen_final, true),
      aleatorio: bool(j.aleatorio, false),
    },
    afirmaciones,
  };
}

function inicioEncuesta(v: unknown): InicioEncuesta {
  const a = (str(v) ?? '').toLowerCase();
  if (a.startsWith('prim')) return 'primero';
  if (a.startsWith('man') || a.startsWith('eleg')) return 'manual';
  return 'alternar';
}

function parseEncuesta(file: string, base: BaseConfig, raw: Raw): EncuestaConfig {
  const j = obj(raw.juego);
  const preguntas: PreguntaEncuesta[] = questions(file, raw).map((q, i) => {
    const pregunta = required(file, q, 'pregunta', i);
    const list = Array.isArray(q.respuestas) ? q.respuestas.map(obj) : [];
    if (list.length === 0 || list.length > 8) {
      throw new ConfigError(file, `La pregunta #${i + 1} debe tener entre 1 y 8 "respuestas" (tiene ${list.length}).`);
    }
    const respuestas: RespuestaEncuesta[] = list.map((r, k) => {
      const texto = str(r.texto);
      if (!texto) throw new ConfigError(file, `La pregunta #${i + 1}, respuesta #${k + 1} no tiene "texto".`);
      const puntos = num(r.puntos, NaN);
      if (!(puntos > 0)) throw new ConfigError(file, `La pregunta #${i + 1}, respuesta "${texto}" necesita "puntos" mayor que 0.`);
      return { texto, puntos: Math.round(puntos), sinonimos: strArr(r.sinonimos) };
    });
    // El tablero siempre va de la más a la menos popular
    respuestas.sort((a, b) => b.puntos - a.puntos);
    return { pregunta, imagen: str(q.imagen), bonus: bonus(q.bonus), respuestas };
  });
  return {
    ...base,
    tipo: 'encuesta',
    juego: {
      errores_maximos: Math.max(1, Math.round(num(j.errores_maximos, 3))),
      permitir_robo: bool(j.permitir_robo, true),
      inicio: inicioEncuesta(j.inicio),
      aleatorio: bool(j.aleatorio, false),
    },
    preguntas,
  };
}

function parseFile(path: string, text: string): GameConfig {
  const file = path.split('/').pop()!;
  let raw: Raw;
  try {
    raw = parse(text) as Raw;
  } catch (e) {
    throw new ConfigError(file, `TOML inválido: ${(e as Error).message}`);
  }
  const base = parseBase(file, raw);
  switch (base.tipo) {
    case 'rosco':
      return parseRosco(file, base, raw);
    case 'alternativas':
      return parseAlternativas(file, base, raw);
    case 'pasa-la-bola':
      return parsePasaBola(file, base, raw);
    case 'de-espaldas':
      return parseDeEspaldas(file, base, raw);
    case 'me-pongo-de-pie':
      return parseMePongoDePie(file, base, raw);
    case 'encuesta':
      return parseEncuesta(file, base, raw);
  }
}

let cache: GameConfig[] | undefined;

export function getGames(): GameConfig[] {
  if (cache && !import.meta.env.DEV) return cache;
  const games = Object.entries(files).map(([p, t]) => parseFile(p, t));
  const seen = new Set<string>();
  for (const g of games) {
    if (seen.has(g.slug)) throw new ConfigError(g.archivo, `Slug duplicado "${g.slug}".`);
    seen.add(g.slug);
  }
  games.sort((a, b) => a.orden - b.orden || a.titulo.localeCompare(b.titulo, 'es'));
  cache = games;
  return games;
}

export const GAME_LABELS: Record<GameType, { nombre: string; emoji: string }> = {
  rosco: { nombre: 'Rosco del abecedario', emoji: '♻️' },
  alternativas: { nombre: 'Desafío de alternativas', emoji: '🏆' },
  'pasa-la-bola': { nombre: 'Pasa la bola', emoji: '⚽' },
  'de-espaldas': { nombre: 'De espaldas', emoji: '🙈' },
  'me-pongo-de-pie': { nombre: 'Me pongo de pie si…', emoji: '🧍' },
  encuesta: { nombre: '¿Qué dice la gente?', emoji: '📋' },
};

/** Texto del menú: "12 preguntas" / "20 tarjetas" */
export function itemCount(g: GameConfig): string {
  if (g.tipo === 'de-espaldas') return `${g.tarjetas.length} tarjetas`;
  if (g.tipo === 'me-pongo-de-pie') return `${g.afirmaciones.length} frases`;
  if (g.tipo === 'encuesta') return `${g.preguntas.length} encuestas`;
  return `${g.preguntas.length} preguntas`;
}
