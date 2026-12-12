import type { Pelicula } from './peliculas.mock.ts'

// Las películas del prototipo son ficticias. Mientras el backend no guarde su tráiler,
// se muestran cortos de Blender Open Movies (licencia Creative Commons, se pueden insertar).
const DEMO = [
  'eRsGyueVLvQ', // Sintel
  'R6MlUcmOul8', // Tears of Steel
  'Y-rmzh0PI3c', // Cosmos Laundromat
  'WhWc3b3KhnY', // Spring
  'mN0zPOpADL4', // Agent 327
  '_cMxraX_5RE', // Sprite Fright
  'aqz-KE-bpKQ', // Big Buck Bunny
  'PVGeM40dABA', // Coffee Run
  'UXqq0ZvbOnk', // Charge
]

/** Extrae el ID de un enlace de YouTube (watch, youtu.be, embed o ID suelto). */
export function idYoutube(valor: string): string | null {
  const v = valor.trim()
  if (/^[\w-]{11}$/.test(v)) return v
  const m = /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(v)
  return m ? m[1] : null
}

export function trailerDe(pelicula: Pick<Pelicula, 'id' | 'trailer'>): { id: string; demo: boolean } {
  const propio = pelicula.trailer ? idYoutube(pelicula.trailer) : null
  if (propio) return { id: propio, demo: false }
  return { id: DEMO[Math.abs(pelicula.id) % DEMO.length], demo: true }
}
