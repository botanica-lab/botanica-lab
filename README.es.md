# BOTanica: laboratorio de plantas

*Read this in English: [README.md](README.md)*

Un juego de navegador de código abierto sobre lo que las plantas le hacen al cuerpo humano.

Jugás como **Broti**, un pequeño robot botánico con un brote creciendo en la cabeza. Broti no puede comer ni sentir, así que le da cada planta a un **cuerpo de prueba** que reacciona como uno humano, escanea qué cambia y registra el hallazgo en una enciclopedia. Cada descubrimiento desbloquea la siguiente planta o una herramienta nueva, como la tetera para hacer infusiones.

> **BOTanica es un juego educativo. No es consejo médico.** Consultá a un profesional de la salud antes de usar cualquier planta con fines medicinales.

## Estado

Desarrollo inicial. Todavía no hay un juego jugable: el repositorio tiene el formato de datos, la primera ficha de planta y una pantalla de laboratorio sin diseño donde el loop de descubrimiento ya funciona.

## Cómo funciona

- **Especies reales, datos con fuente.** Cada efecto enlaza a una fuente pública de salud y lleva un nivel de evidencia: `established`, `limited`, `traditional` o `not_demonstrated`.
- **Los mitos también cuentan.** Probar un uso popular que la evidencia no respalda desbloquea una entrada de la enciclopedia que lo dice.
- **Sin dosis reales.** El juego usa dosis abstractas (baja, normal, alta) y nunca da cantidades ni instrucciones de preparación.
- **Dos modos.** Adulto y niño comparten los mismos datos y los cuentan distinto.
- **Dos idiomas.** Español e inglés desde el primer día.

## Estructura del repositorio

```
data/
  plants/     un archivo JSON por especie
  schema/     plant.schema.json, el formato que toda ficha debe cumplir
src/
  engine/     lógica del juego, sin interfaz
  ui/         componentes de React
  locales/    textos de la interfaz, un archivo por idioma
scripts/      validate-plants.mjs
public/art/   ilustraciones
```

## Correrlo en tu máquina

Necesitás Node.js 22 o más nuevo.

```
npm install
npm run dev        # abre el juego en http://localhost:5173
npm run validate   # revisa cada ficha de planta contra el esquema
npm test           # corre los tests del motor
npm run build      # chequea tipos y arma la versión de producción
```

## Cómo contribuir

La forma más fácil de ayudar es agregar una planta o corregir un dato. Los pasos están en [CONTRIBUTING.md](CONTRIBUTING.md) (en inglés).

Todo el repositorio se escribe en inglés: código, comentarios, claves de los JSON, commits, issues y pull requests. El español aparece solo en este archivo y en los textos traducidos del juego.

## Licencias

| Parte | Licencia | Archivo |
| --- | --- | --- |
| Código (`src/`, salvo `src/art/`) | MIT | [LICENSE](LICENSE) |
| Datos de plantas (`data/`) | CC BY-SA 4.0 | [LICENSE-DATA](LICENSE-DATA) |
| Arte y el personaje Broti (`public/art/`, `src/art/`) | CC BY-NC-SA 4.0 | [LICENSE-ART](LICENSE-ART) |

El nombre y el logo no están cubiertos por estas licencias.
