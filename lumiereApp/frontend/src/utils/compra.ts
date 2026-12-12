// Reglas de la compra de entradas que hoy viven en el front.
// Cuando exista el backend de compras, estos precios y el historial vendrán de la API.

export type TipoEntrada = 'general' | 'nino' | 'mayor' | 'conadis'

export interface TipoEntradaInfo {
  id: TipoEntrada
  nombre: string
  detalle: string
  /** Factor sobre el precio base de la función. */
  factor: number
}

export const TIPOS_ENTRADA: TipoEntradaInfo[] = [
  { id: 'general', nombre: 'General', detalle: 'Desde 12 años', factor: 1 },
  { id: 'nino', nombre: 'Niño', detalle: 'De 2 a 11 años', factor: 0.75 },
  { id: 'mayor', nombre: 'Adulto mayor', detalle: 'Desde 60 años · presentar DNI', factor: 0.7 },
  { id: 'conadis', nombre: 'CONADIS', detalle: 'Con carné CONADIS vigente', factor: 0.5 },
]

export const NOMBRE_TIPO: Record<TipoEntrada, string> = Object.fromEntries(
  TIPOS_ENTRADA.map((t) => [t.id, t.nombre]),
) as Record<TipoEntrada, string>

/** Cargo por servicio online, por entrada. */
export const CARGO_SERVICIO = 1.5

/** Minutos que se retienen las butacas mientras se completa la compra. */
export const MINUTOS_RETENCION = 8

export const MAX_ASIENTOS = 6

export const redondear = (n: number) => Math.round(n * 100) / 100

export function precioTipo(base: number, tipo: TipoEntrada): number {
  const info = TIPOS_ENTRADA.find((t) => t.id === tipo)!
  // Redondeado a 10 céntimos, como en boletería
  return Math.round(base * info.factor * 10) / 10
}

export const soles = (n: number) => `S/ ${n.toFixed(2)}`

// ---------- Historial de compras (localStorage) ----------

export type MetodoPago = 'tarjeta' | 'yape'

export interface CompraGuardada {
  codigo: string
  funcionId: number
  reservas: Array<{ id: string; asiento: string; tipo: TipoEntrada }>
  metodo: MetodoPago
  /** Últimos 4 dígitos o celular enmascarado. */
  referenciaPago: string
  total: number
  creadoEn: string
}

const CLAVE = 'lumiere:compras:v1'

export function leerCompras(): CompraGuardada[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) ?? '[]') as CompraGuardada[]
  } catch {
    return []
  }
}

export function guardarCompra(compra: CompraGuardada) {
  const todas = leerCompras().filter((c) => c.codigo !== compra.codigo)
  localStorage.setItem(CLAVE, JSON.stringify([compra, ...todas].slice(0, 100)))
}

export function buscarCompraDeReserva(reservaId: string) {
  const compra = leerCompras().find((c) => c.reservas.some((r) => r.id === reservaId))
  return compra ? { compra, reserva: compra.reservas.find((r) => r.id === reservaId)! } : null
}

export function generarCodigoCompra(): string {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 8; i++) s += letras[Math.floor(Math.random() * letras.length)]
  return `LUM-${s.slice(0, 4)}-${s.slice(4)}`
}

/** Contenido del QR que el lector de la sala validaría. */
export const contenidoQr = (reservaId: string, funcionId: number | string, asiento: string) =>
  `LUMIERE|${reservaId}|F${funcionId}|${asiento}`

// ---------- Calendario (.ics) ----------

function aIcs(d: Date) {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

export function descargarIcs(opts: {
  titulo: string
  fecha: string
  hora: string
  duracionMin: number
  lugar: string
  descripcion: string
}) {
  const inicio = new Date(`${opts.fecha}T${opts.hora}`)
  const fin = new Date(inicio.getTime() + (opts.duracionMin + 20) * 60_000)
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lumiere Cines//ES',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@lumiere.pe`,
    `DTSTAMP:${aIcs(new Date())}`,
    `DTSTART:${aIcs(inicio)}`,
    `DTEND:${aIcs(fin)}`,
    `SUMMARY:${opts.titulo}`,
    `LOCATION:${opts.lugar}`,
    `DESCRIPTION:${opts.descripcion}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Tu función empieza en 1 hora',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `lumiere-${opts.fecha}-${opts.hora.replace(':', '')}.ics`
  a.click()
  URL.revokeObjectURL(url)
}

// ---------- Tarjetas (validación de demo) ----------

export function marcaTarjeta(numero: string): 'visa' | 'mastercard' | 'amex' | 'diners' | null {
  const n = numero.replace(/\D/g, '')
  if (/^4/.test(n)) return 'visa'
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'mastercard'
  if (/^3[47]/.test(n)) return 'amex'
  if (/^3(0|6|8)/.test(n)) return 'diners'
  return null
}

export function luhnValido(numero: string): boolean {
  const n = numero.replace(/\D/g, '')
  if (n.length < 13 || n.length > 19) return false
  let suma = 0
  let doble = false
  for (let i = n.length - 1; i >= 0; i--) {
    let d = Number(n[i])
    if (doble) {
      d *= 2
      if (d > 9) d -= 9
    }
    suma += d
    doble = !doble
  }
  return suma % 10 === 0
}

export function formatearTarjeta(valor: string): string {
  return valor
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim()
}

export function vencimientoValido(mmaa: string): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(mmaa)
  if (!m) return false
  const mes = Number(m[1])
  const anio = 2000 + Number(m[2])
  if (mes < 1 || mes > 12) return false
  const finDeMes = new Date(anio, mes, 0, 23, 59)
  return finDeMes >= new Date()
}
