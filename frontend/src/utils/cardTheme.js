import { RARITIES } from './constants.js'

const aRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const aHex = (rgb) =>
  `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`
const mezclar = (a, b, t) => {
  const [x, y] = [aRgb(a), aRgb(b)]
  return aHex(x.map((v, i) => v * (1 - t) + y[i] * t))
}

const luminancia = (hex) => {
  const [r, g, b] = aRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const RAREZA_COLORES = {
  comun: '#8b929e',
  rara: '#3b82f6',
  epica: '#a855f7',
  leyenda: '#f97316',
}

export const normalizarRareza = (rareza) => {
  const raw = typeof rareza === 'string' ? rareza : rareza?.name || rareza?.label || ''
  const limpio = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()

  if (limpio === 'icono' || limpio === 'leyenda' || limpio === 'icon' || limpio === 'legend') {
    return { name: 'Leyenda', slug: 'legend', color: RAREZA_COLORES.leyenda }
  }
  if (limpio === 'epica' || limpio === 'epic') {
    return { name: 'Épica', slug: 'epic', color: RAREZA_COLORES.epica }
  }
  if (limpio === 'rara' || limpio === 'rare') {
    return { name: 'Rara', slug: 'rare', color: RAREZA_COLORES.rara }
  }
  return { name: 'Común', slug: 'common', color: RAREZA_COLORES.comun }
}

export const colorDeRareza = (rareza) => {
  const normalizada = normalizarRareza(rareza)
  if (normalizada.color && /^#[0-9a-fA-F]{6}$/.test(normalizada.color)) {
    return normalizada.color
  }

  const encontrado = RARITIES.find((r) => normalizarRareza(r.name).name === normalizada.name)?.color
  return encontrado && /^#[0-9a-fA-F]{6}$/.test(encontrado) ? encontrado : RAREZA_COLORES.comun
}

export const temaDeCarta = (hex) => {
  const hexValido = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : RAREZA_COLORES.comun
  const clara = luminancia(hexValido) > 0.45
  return {
    clara,
    brillo: mezclar(hexValido, '#ffffff', 0.25),
    base: hexValido,
    fondo: mezclar(hexValido, '#000000', 0.62),
  }
}