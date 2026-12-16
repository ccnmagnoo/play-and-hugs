# Play & Hugs · Juegos para iniciar charlas

Plataforma web (Astro + React + TypeScript) con tres dinámicas grupales para proyectar en pantalla:

| Tipo (`tipo`)    | Juego                                                                 |
| ---------------- | --------------------------------------------------------------------- |
| `rosco`          | Rueda del abecedario: una definición por letra, con letras bonus x2/x3 |
| `alternativas`   | 10–15 preguntas con 4 alternativas, escalera de puntos y comodín 50:50 |
| `pasa-la-bola`   | Suena la música, se detiene al azar (15–35 s) y quien tiene la bola responde |
| `de-espaldas`    | Un voluntario de espaldas a la pantalla adivina la palabra con pistas de su equipo (60 s por ronda) |
| `me-pongo-de-pie` | Rompehielo: quien se identifica con la frase se pone de pie; los equipos predicen el % y un termómetro lo revela |
| `encuesta`       | ¿Qué dice la gente?: adivinar las respuestas más populares de una encuesta; 3 errores y el otro equipo puede robar |

> También se aceptan los alias `pasapalabra`, `millonario` y `pasa-pelota` en `tipo`.

## Uso

```powershell
npm install
npm run dev      # http://localhost:4321  (recarga al editar los TOML)
npm run build    # genera el sitio estático en dist/
npm run preview  # sirve dist/
```

**Cada archivo `.toml` dentro de `config/` genera un juego** en `/juego/<nombre-del-archivo>/` y una tarjeta en el menú.
Dos TOML del mismo tipo = dos juegos; usa `subtitulo` para diferenciarlos.
Si un TOML tiene un error, la compilación se detiene con un mensaje que indica el archivo y la pregunta.

## Atajos del presentador

| Tecla | Acción |
| ----- | ------ |
| `F` / `M` | Pantalla completa / silenciar |
| `Enter` | Comenzar · Acierto · Siguiente |
| **Rosco:** `Espacio`/`P` pasa · `X` error · `R` ver respuesta · `Esc` pausa |
| **Alternativas:** `1-4` o `A-D` responder · `H` comodín 50:50 |
| **Pasa la bola:** `S` detener música ya · `R` ver respuesta · `X` error |
| **De espaldas:** `Enter` acierto · `Espacio` pasa · `X` dijeron una palabra prohibida (resta) · `Esc` pausa |
| **Me pongo de pie:** `1-4` predicción del equipo activo · `↑/↓` contar (`Shift` = de 5 en 5) · `Enter` avanzar |
| **¿Qué dice la gente?:** `1-8` revela una respuesta · `X` error · `/` escribir lo que dijo el equipo (`Enter` busca, `Esc` sale) · `Enter` cierra la ronda / siguiente pregunta |

Con `equipos`, haz clic en el marcador de un equipo (barra superior) para elegir quién responde.

## Referencia del TOML

Campos comunes:

```toml
tipo = "rosco"                 # rosco | alternativas | pasa-la-bola | de-espaldas | me-pongo-de-pie | encuesta
titulo = "Rosco de la Energía"
subtitulo = "Versión niños"    # opcional: diferencia versiones del mismo juego
descripcion = "Texto de la pantalla inicial"   # opcional
logos = ["/img/mi-logo.png", "https://ejemplo.cl/logo.svg"]  # opcional, en la pantalla inicial
instrucciones = ["Regla 1", "Regla 2"]         # opcional
equipos = ["Equipo Sol", "Equipo Viento"]      # opcional: marcador por equipo
orden = 1                                      # opcional: orden en el menú

[tema]                         # opcional
primario = "#1d4ed8"
secundario = "#7c3aed"
acento = "#facc15"
fondo = "https://.../imagen.jpg"   # opcional, se mezcla con el degradado
iconos = true                       # íconos flotantes de energía
```

Todas las preguntas aceptan `imagen = "URL"` (se muestra circular, `object-fit: cover`, `border-radius: 1000px`)
y `bonus = 2` o `3` para multiplicar los puntos. Las imágenes locales van en `public/` (ej. `public/img/x.png` → `"/img/x.png"`).

### `rosco`

```toml
[juego]
tiempo_total = 300         # segundos, 0 = sin límite
puntos_por_acierto = 10
penalizacion = 0

[[preguntas]]
letra = "A"
modo = "empieza"           # o "contiene"
pregunta = "Máquina que transforma el viento en electricidad."
respuesta = "Aerogenerador"
imagen = "/img/turbina.svg"
bonus = 2
```

### `alternativas`

```toml
[juego]
tiempo_por_pregunta = 30   # 0 = sin límite
comodin_5050 = true
puntos_base = 100          # puntos = base × nº de pregunta (si no se indica "puntos")
termina_al_fallar = false
rotar_equipos = true

[[preguntas]]
pregunta = "¿Cuál es renovable?"
alternativas = ["Petróleo", "Carbón", "Energía solar", "Gas natural"]
correcta = "C"             # letra A-D, número 1-4 o el texto exacto
explicacion = "Se muestra tras responder"   # opcional
puntos = 500               # opcional
```

### `pasa-la-bola`

```toml
[juego]
# musica: opcional (ver "Música de Pasa la bola")
orden_musica = "rotar"          # "rotar" o "aleatorio"
volumen_musica = 0.7
min_segundos = 15
max_segundos = 35
puntos_por_acierto = 10
aleatorio = true
tiempo_respuesta = 20           # 0 = sin límite

[[preguntas]]
pregunta = "Di una forma de ahorrar energía."
respuesta = "Apagar luces..."   # opcional
# o con alternativas (se corrige solo si defines "correcta"):
# alternativas = ["Solar", "Eólica", "Nuclear"]
# correcta = 2
```

### `de-espaldas`

Un voluntario se para **de espaldas a la pantalla**, mirando al público. La pantalla muestra la palabra, su imagen
y las palabras prohibidas: todos la ven menos él. Su equipo le da pistas (o hace mímica) y suman los que más
adivinan en el tiempo. Con `equipos`, los turnos rotan solos entre equipos.

```toml
[juego]
segundos_por_ronda = 60
modo = "describir"       # describir | mimica | una-palabra
puntos_por_acierto = 10
penalizacion_tabu = 5    # se resta con X
pasadas_por_ronda = 3
rondas_por_equipo = 2
aleatorio = true

[[tarjetas]]
palabra = "Panel solar"
imagen = "/img/panel.svg"
prohibidas = ["Sol", "Techo", "Energía", "Eléctrica"]
dato = "Transforma la luz del sol en electricidad."   # opcional, sale tras el acierto

[[tarjetas]]
palabra = "Andar en bicicleta"
imagen = "/img/bici.svg"
modo = "mimica"          # opcional: cambia el modo solo en esta tarjeta
bonus = 2
```

Las tarjetas acertadas o con tabú salen del mazo; las pasadas vuelven al final. Si se acaban las tarjetas, el juego termina.

### `me-pongo-de-pie`

Aparece una frase ("Ahora mismo tienes un cargador enchufado sin nada conectado"). Antes de pararse, cada equipo
predice qué parte del grupo lo hará (pocos, algunos, muchos, casi todos). Luego quien se identifica se pone de pie,
el presentador cuenta con `↑/↓` y un termómetro revela el porcentaje real. Suma quien predijo el rango correcto.
No hay respuestas buenas ni malas: nadie queda expuesto.

```toml
[juego]
accion = "pararse"       # pararse | levantar-mano | moverse
participantes = 0        # 0 = se pregunta al comenzar
prediccion = true        # false = sin puntajes, solo descubrir al grupo
cortes = [25, 50, 75]    # rangos en %: Pocos · Algunos · Muchos · Casi todos (1 a 5 cortes)
puntos_por_acierto = 10
resumen_final = true     # perfil del grupo: frases ordenadas por %, agrupadas por categoría
aleatorio = false

[[afirmaciones]]
texto = "Ahora mismo tienes un cargador enchufado sin nada conectado."
imagen = "/img/vampiro.svg"
categoria = "hogar"      # opcional, agrupa el resumen final
dato = "Aunque no cargue nada, algunos cargadores siguen consumiendo un poco."   # opcional, sale al revelar
bonus = 2                # opcional
```

- `levantar-mano` sirve para niños, salas chicas o personas con movilidad reducida; `moverse` pide ir a un lado de la sala.
- Un porcentaje justo en un corte (ej. 75 %) cuenta para el rango de arriba.
- Durante el conteo, "+1 persona en la sala" ajusta el total si llega alguien.

### `encuesta`

Cada pregunta tiene un tablero con respuestas ocultas, de la más a la menos popular. El equipo que tiene el
control dice respuestas: si está en el tablero se da vuelta y sus puntos van al pozo; si no, es un error.
Con `errores_maximos` errores, el otro equipo puede **robar** todo el pozo con una sola respuesta.
Se adivina qué diría la gente, no qué es lo correcto: pueden jugar niños, adultos y quien no sepa de energía.

```toml
[juego]
errores_maximos = 3
permitir_robo = true       # solo con 2 o más equipos
inicio = "alternar"        # alternar (parte otro equipo cada pregunta) · primero · manual
aleatorio = false

[[preguntas]]
pregunta = "Nombra una forma de ahorrar energía en casa."
imagen = "/img/ampolleta-led.svg"
bonus = 2                  # opcional: multiplica los puntos de la pregunta
respuestas = [
  { texto = "Apagar las luces", puntos = 40, sinonimos = ["apagar la luz"] },
  { texto = "Usar ampolletas LED", puntos = 25, sinonimos = ["led"] },
  { texto = "Desenchufar el cargador", puntos = 18 },
]
```

- **De 1 a 8 respuestas** por pregunta; el tablero las ordena solo por `puntos`.
- **`puntos` = personas que dieron esa respuesta.** Haz una encuesta abierta con 20 o 30 personas de tu público,
  agrupa las respuestas parecidas y deja las 4 o 5 más repetidas.
- **Buscar escribiendo:** el presentador escribe lo que dijo el equipo y el juego lo busca en `texto` y `sinonimos`.
  No distingue tildes, mayúsculas, artículos ni plurales simples ("luces" = "luz"), y acepta la misma raíz
  ("apagué" ≈ "apagar"). Si no la encuentra, no marca error: lo decide el presentador con `X`.
- **El equipo que responde** se elige con `inicio`, o haciendo clic en su puntaje en la barra superior.
- `Enter` en medio de una ronda la cierra y el equipo con el control se lleva el pozo. Al cerrar, se muestran
  en gris las respuestas que nadie dijo.

## Imágenes incluidas

`public/img/` trae ilustraciones del área energética listas para usar: gas licuado, reloj, reloj de arena, clima,
celular, televisión, refrigerador, lavadora, microondas, computador, hervidor, ventilador, aire acondicionado,
estufa, calefont, cargador, zapatilla, transformador, torre eléctrica, medidor, boleta de la luz, vampiro (consumo
en espera), electrolinera, hidrógeno verde, casa solar, paneles solares, ampolleta LED, leña, y más.

Abre **`/imagenes/`** (enlace al pie del menú) para verlas todas: un clic copia la línea `imagen = "..."` para tu TOML.
Las ilustraciones vectoriales se generan con `python scripts/generar-imagenes.py` (edítalo para cambiar colores o agregar otras).

## Música de Pasa la bola

Copia tus canciones (mp3, ogg, wav, m4a…) en **`public/audio/`**. En cada ronda suena una canción distinta:

| En `[juego]` | Qué canciones usa |
| ------------ | ----------------- |
| *(sin `musica`)* | Todas las de `public/audio/`, en orden alfabético (nómbralas `01-…`, `02-…`) |
| `musica = "ninos/"` | Todas las de `public/audio/ninos/` (útil para separar versiones) |
| `musica = ["a.mp3", "b.mp3"]` | Solo esas (nombres dentro de `public/audio/` o URLs `https://…`) |
| `musica = "sintetizada"` | Melodía generada, sin archivos |

`orden_musica = "rotar"` las recorre en orden y vuelve a empezar; `"aleatorio"` elige al azar sin repetir la anterior.
Si nombras un archivo que no existe, la compilación avisa con el nombre exacto. Si no hay audios, se usa la melodía sintetizada.
Tras agregar canciones, recarga la página en `npm run dev` o vuelve a ejecutar `npm run build`.

## Sonido

Todos los efectos (acierto, error, pasa, bonus, suspenso, silbato, fanfarria…) y la música por defecto se
sintetizan con Web Audio: no se necesitan archivos. El navegador activa el audio tras el primer clic o tecla.

## Estructura

```
config/                 ← un .toml por juego
public/img/             ← imágenes de ejemplo y logos
src/lib/config.ts       ← lectura y validación de los TOML
src/lib/sound.ts        ← efectos y música
src/components/games/   ← Rosco, Alternativas, PasaLaBola, DeEspaldas, MePongoDePie, Encuesta (+ games.css)
src/components/common/  ← fondo, transiciones, marcador, pantallas inicio/final
```
