import type { Pelicula } from '../data/peliculas.mock.ts'
import type { Sede } from '../data/sedes.mock.ts'
import type { Idioma } from '../data/funciones.mock.ts'
import type { Formato } from '../data/peliculas.mock.ts'

export interface FuncionApi {
  id: number
  peliculaId: number
  sedeId: number
  sala: string
  fecha: string
  hora: string
  idioma: Idioma
  formato: Formato
  precio: number
}

export type CategoriaConfiteria = 'combos' | 'canchita' | 'bebidas' | 'snacks'

export interface ProductoConfiteria {
  id: number
  nombre: string
  descripcion: string
  categoria: CategoriaConfiteria
  precio: number
  tono: number
  imagen?: string
  destacado: boolean
  disponible: boolean
}

export interface AsientoEstado {
  codigo: string
  fila: string
  numero: number
  ocupado: boolean
}

export interface MapaAsientosResponse {
  funcionId: string
  filas: string[]
  columnas: number[]
  ocupados: string[]
  asientos: AsientoEstado[]
  disponibles: number
  total: number
}

export interface ReservaDTO {
  id: string
  funcion_id: string
  asiento: string
  nombre_cliente: string
  reservado_en: string
}

export interface VentaConfiteriaDTO {
  id: string
  sedeId: number | null
  nombreCliente: string
  items: Array<{
    productoId: number
    nombre: string
    cantidad: number
    precioUnitario: number
    subtotal: number
  }>
  total: number
  creadoEn: string
}

export interface UsuarioAuth {
  id: string
  nombre: string
  correo: string
  rol: 'cliente' | 'admin'
  creadoEn?: string
}

export interface ReporteRecaudacion {
  boletosVendidos: number
  recaudacionBoletos: number
  pedidosConfiteria: number
  recaudacionConfiteria: number
  totalGeneral: number
}

export interface ReporteOcupacion {
  funcionId: string
  ocupados: number
  capacidad: number
  porcentaje: number
}

export class ApiError extends Error {
  readonly status: number
  readonly codigo?: string

  constructor(status: number, message: string, codigo?: string) {
    super(message)
    this.status = status
    this.codigo = codigo
  }
}

async function pedir<T>(ruta: string, opciones?: RequestInit): Promise<T> {
  const res = await fetch(ruta, {
    headers: {
      'Content-Type': 'application/json',
      ...(opciones?.headers ?? {}),
    },
    ...opciones,
  })
  const json = (await res.json().catch(() => ({}))) as {
    data?: T
    error?: string
    codigo?: string
    ok?: boolean
  }
  if (!res.ok) {
    throw new ApiError(res.status, json.error ?? `Error HTTP ${res.status}`, json.codigo)
  }
  return (json.data !== undefined ? json.data : json) as T
}

export const api = {
  // Catálogo
  listarPeliculas: () => pedir<Pelicula[]>('/api/peliculas'),
  crearPelicula: (pelicula: {
    titulo: string
    sinopsis: string
    generos: string[]
    duracionMin: number
    clasificacion: Pelicula['clasificacion']
    tono?: number
    imagen?: string
    estado: Pelicula['estado']
    esEstreno: boolean
    formatos: Formato[]
    fechaEstreno?: string
    director?: string
    reparto?: string[]
  }) =>
    pedir<Pelicula>('/api/peliculas', {
      method: 'POST',
      body: JSON.stringify(pelicula),
    }),
  eliminarPelicula: (id: number) =>
    pedir<{ ok: boolean }>(`/api/peliculas/${id}`, { method: 'DELETE' }),

  listarSedes: () => pedir<Sede[]>('/api/sedes'),

  listarFunciones: (filtros?: { peliculaId?: number; sedeId?: number }) => {
    const qs = new URLSearchParams()
    if (filtros?.peliculaId) qs.set('peliculaId', String(filtros.peliculaId))
    if (filtros?.sedeId) qs.set('sedeId', String(filtros.sedeId))
    const sufijo = qs.toString() ? `?${qs.toString()}` : ''
    return pedir<FuncionApi[]>(`/api/funciones${sufijo}`)
  },
  obtenerFuncion: (id: number) => pedir<FuncionApi>(`/api/funciones/${id}`),
  obtenerAsientos: (funcionId: number | string) =>
    pedir<MapaAsientosResponse>(`/api/funciones/${funcionId}/asientos`),

  // Reservas (usa POST /api/reservas real de @lumiere/reservas)
  crearReserva: (cuerpo: { funcion_id: string; asiento: string; nombre_cliente: string }) =>
    pedir<ReservaDTO>('/api/reservas', {
      method: 'POST',
      body: JSON.stringify(cuerpo),
    }),
  listarReservas: (cliente?: string) => {
    const sufijo = cliente ? `?cliente=${encodeURIComponent(cliente)}` : ''
    return pedir<ReservaDTO[]>(`/api/reservas${sufijo}`)
  },
  cancelarReserva: (id: string, motivo: string) =>
    pedir<{ ok: boolean }>(`/api/reservas/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ motivo }),
    }),

  // Confitería / Dulcería
  listarProductosConfiteria: () => pedir<ProductoConfiteria[]>('/api/confiteria/productos'),
  crearProductoConfiteria: (producto: {
    nombre: string
    descripcion: string
    categoria: CategoriaConfiteria
    precio: number
    destacado?: boolean
  }) =>
    pedir<ProductoConfiteria>('/api/confiteria/productos', {
      method: 'POST',
      body: JSON.stringify(producto),
    }),
  registrarVentaConfiteria: (cuerpo: {
    sedeId: number | null
    nombreCliente: string
    items: Array<{ productoId: number; cantidad: number }>
  }) =>
    pedir<VentaConfiteriaDTO>('/api/confiteria/ventas', {
      method: 'POST',
      body: JSON.stringify(cuerpo),
    }),
  listarVentasConfiteria: () => pedir<VentaConfiteriaDTO[]>('/api/confiteria/ventas'),

  // Auth
  login: (correo: string, clave: string) =>
    pedir<{ token: string; usuario: UsuarioAuth }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo, clave }),
    }),
  register: (nombre: string, correo: string, clave: string) =>
    pedir<{ token: string; usuario: UsuarioAuth }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ nombre, correo, clave }),
    }),
  logout: (token: string) =>
    pedir<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),

  // Reportes
  obtenerRecaudacion: () => pedir<ReporteRecaudacion>('/api/reportes/recaudacion'),
  obtenerOcupacion: () => pedir<ReporteOcupacion[]>('/api/reportes/ocupacion'),
}

