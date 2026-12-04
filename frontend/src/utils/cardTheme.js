import { RARITIES } from './constants.js'

// Los colores de cada carta se calculan aquí (y no con color-mix de CSS) para que
// se vean igual en cualquier navegador.

const aRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const aHex = (rgb) =>
  `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`
const mezclar = (a, b, t) => {
  const [x, y] = [aRgb(a), aRgb(b)]
  return aHex(x.map((v, i) => v * (1 - t) + y[i] * t))
}

// Luminancia relativa (0 negro, 1 blanco)
const luminancia = (hex) => {
  const [r, g, b] = aRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// El color de una rareza sale de la lista del frontend, así el tema no depende de lo que guarde la base de datos
export const colorDeRareza = (rareza) => {
  const encontrado = rareza?.name ? RARITIES.find((r) => r.name === rareza.name)?.color : null
  const candidato = encontrado ?? rareza?.color ?? '#6f6f6f'
  return /^#[0-9a-fA-F]{6}$/.test(candidato) ? candidato : '#6f6f6f'
}
// Degradado de la tarjeta y si necesita texto oscuro (cartas claras) o claro (cartas oscuras)
export const temaDeCarta = (hex) => {
  const clara = luminancia(hex) > 0.28
  return {
    clara,
    brillo: mezclar(hex, '#ffffff', clara ? 0.35 : 0.2),
    base: hex,
    fondo: mezclar(hex, '#000000', clara ? 0.3 : 0.62),
  }
}
