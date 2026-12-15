export type GameType = 'rosco' | 'alternativas' | 'pasa-la-bola';

export interface Tema {
  /** Color principal del fondo/degradado */
  primario: string;
  /** Segundo color del degradado */
  secundario: string;
  /** Color de acento (botones, brillos) */
  acento: string;
  /** Imagen de fondo opcional (URL) que se mezcla con el degradado */
  fondo?: string;
  /** Muestra íconos flotantes (sol, rayo, hoja, gota...) */
  iconos: boolean;
}

export interface BaseConfig {
  slug: string;
  archivo: string;
  tipo: GameType;
  titulo: string;
  subtitulo?: string;
  descripcion?: string;
  logos: string[];
  instrucciones: string[];
  equipos: string[];
  orden: number;
  tema: Tema;
}

export type Bonus = 1 | 2 | 3;

export interface RoscoQuestion {
  letra: string;
  /** "empieza" = empieza con la letra · "contiene" = contiene la letra */
  modo: 'empieza' | 'contiene';
  pregunta: string;
  respuesta: string;
  imagen?: string;
  bonus: Bonus;
}

export interface RoscoConfig extends BaseConfig {
  tipo: 'rosco';
  juego: {
    /** Segundos totales del rosco (0 = sin límite) */
    tiempo_total: number;
    puntos_por_acierto: number;
    /** Puntos que se restan por error (0 = no resta) */
    penalizacion: number;
  };
  preguntas: RoscoQuestion[];
}

export interface AlternativasQuestion {
  pregunta: string;
  alternativas: string[];
  /** índice 0-based de la alternativa correcta */
  correcta: number;
  imagen?: string;
  puntos?: number;
  explicacion?: string;
  bonus: Bonus;
}

export interface AlternativasConfig extends BaseConfig {
  tipo: 'alternativas';
  juego: {
    /** Segundos por pregunta (0 = sin límite) */
    tiempo_por_pregunta: number;
    /** Comodín 50:50 disponible (una vez por partida) */
    comodin_5050: boolean;
    /** Puntos base; si una pregunta no define "puntos", se usa base × nivel */
    puntos_base: number;
    /** Si es true, el juego termina con el primer error */
    termina_al_fallar: boolean;
    /** Rota el equipo activo en cada pregunta */
    rotar_equipos: boolean;
  };
  preguntas: AlternativasQuestion[];
}

export interface PasaBolaQuestion {
  pregunta: string;
  respuesta?: string;
  alternativas?: string[];
  correcta?: number;
  imagen?: string;
  bonus: Bonus;
}

export interface PasaBolaConfig extends BaseConfig {
  tipo: 'pasa-la-bola';
  juego: {
    /** Canciones a usar (URLs ya resueltas). Vacío = música sintetizada. */
    musica: string[];
    /** "rotar": una canción distinta por ronda, en orden · "aleatorio": al azar sin repetir seguidas */
    orden_musica: 'rotar' | 'aleatorio';
    /** Volumen de la música (0 a 1) */
    volumen_musica: number;
    min_segundos: number;
    max_segundos: number;
    puntos_por_acierto: number;
    /** Mezcla las preguntas al iniciar */
    aleatorio: boolean;
    /** Segundos para responder (0 = sin límite) */
    tiempo_respuesta: number;
  };
  preguntas: PasaBolaQuestion[];
}

export type GameConfig = RoscoConfig | AlternativasConfig | PasaBolaConfig;
