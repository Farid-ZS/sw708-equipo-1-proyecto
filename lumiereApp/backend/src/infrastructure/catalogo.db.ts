import crypto from 'node:crypto'
import { pool } from '../db.ts'
import {
  CONFITERIA_SEED,
  PELICULAS_SEED,
  SEDES_SEED,
  USUARIOS_SEED,
  generarFuncionesSeed,
  type CancelacionDTO,
  type FuncionDTO,
  type PeliculaDTO,
  type ProductoConfiteriaDTO,
  type SedeDTO,
  type VentaConfiteriaDTO,
} from '../data/seed.ts'

export interface BoletoFila {
  id: string
  funcion_id: string
  asiento: string
  nombre_cliente: string
  reservado_en: string
}

interface UsuarioInterno {
  id: string
  nombre: string
  correo: string
  passwordHash: string
  rol: 'cliente' | 'admin'
  creadoEn: string
}

/** Almacén de respaldo en memoria si PostgreSQL no está disponible al momento de la consulta. */
class MemoriaFallback {
  sedes: SedeDTO[] = SEDES_SEED.map((s, i) => ({ id: i + 1, ...s }))
  peliculas: PeliculaDTO[] = PELICULAS_SEED.map((p, i) => ({ id: i + 1, ...p }))
  funciones: FuncionDTO[] = generarFuncionesSeed(this.peliculas, this.sedes).map((f, i) => ({
    id: i + 1,
    ...f,
  }))
  productos: ProductoConfiteriaDTO[] = CONFITERIA_SEED.map((p, i) => ({ id: i + 1, ...p }))
  ventasConfiteria: VentaConfiteriaDTO[] = []
  cancelaciones: CancelacionDTO[] = []
  usuarios: UsuarioInterno[] = USUARIOS_SEED.map((u) => ({
    ...u,
    creadoEn: new Date().toISOString(),
  }))
}

export const fallback = new MemoriaFallback()

let inicializacionPromesa: Promise<boolean> | null = null
let dbDisponible = false

export function estaDbDisponible(): boolean {
  return dbDisponible
}

const DDL_SQL = `
CREATE TABLE IF NOT EXISTS boletos (
  id UUID PRIMARY KEY,
  funcion_id VARCHAR(50) NOT NULL,
  asiento VARCHAR(10) NOT NULL,
  nombre_cliente VARCHAR(150) NOT NULL,
  reservado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_boleto_funcion_asiento UNIQUE (funcion_id, asiento)
);

CREATE TABLE IF NOT EXISTS sedes (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL UNIQUE,
  ciudad VARCHAR(80) NOT NULL,
  direccion VARCHAR(255) NOT NULL,
  salas INTEGER NOT NULL DEFAULT 6,
  formatos JSONB NOT NULL DEFAULT '["2D"]'::jsonb
);

CREATE TABLE IF NOT EXISTS peliculas (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(160) NOT NULL UNIQUE,
  sinopsis TEXT NOT NULL,
  generos JSONB NOT NULL DEFAULT '[]'::jsonb,
  duracion_min INTEGER NOT NULL,
  clasificacion VARCHAR(10) NOT NULL,
  tono INTEGER NOT NULL DEFAULT 36,
  imagen TEXT,
  estado VARCHAR(20) NOT NULL DEFAULT 'cartelera',
  es_estreno BOOLEAN NOT NULL DEFAULT FALSE,
  formatos JSONB NOT NULL DEFAULT '["2D"]'::jsonb,
  fecha_estreno VARCHAR(20),
  director VARCHAR(120),
  reparto JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS funciones (
  id SERIAL PRIMARY KEY,
  pelicula_id INTEGER NOT NULL REFERENCES peliculas(id) ON DELETE CASCADE,
  sede_id INTEGER NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
  sala VARCHAR(40) NOT NULL DEFAULT 'Sala 1',
  fecha VARCHAR(20) NOT NULL,
  hora VARCHAR(10) NOT NULL,
  idioma VARCHAR(30) NOT NULL,
  formato VARCHAR(10) NOT NULL,
  precio NUMERIC(8,2) NOT NULL DEFAULT 21.00
);

CREATE TABLE IF NOT EXISTS productos_confiteria (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(140) NOT NULL UNIQUE,
  descripcion TEXT NOT NULL,
  categoria VARCHAR(40) NOT NULL,
  precio NUMERIC(8,2) NOT NULL,
  tono INTEGER NOT NULL DEFAULT 36,
  imagen TEXT,
  destacado BOOLEAN NOT NULL DEFAULT FALSE,
  disponible BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ventas_confiteria (
  id UUID PRIMARY KEY,
  sede_id INTEGER,
  nombre_cliente VARCHAR(150) NOT NULL,
  items JSONB NOT NULL,
  total NUMERIC(10,2) NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY,
  nombre VARCHAR(140) NOT NULL,
  correo VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  rol VARCHAR(20) NOT NULL DEFAULT 'cliente',
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cancelaciones (
  id UUID PRIMARY KEY,
  boleto_id UUID NOT NULL,
  funcion_id VARCHAR(50) NOT NULL,
  asiento VARCHAR(10) NOT NULL,
  nombre_cliente VARCHAR(150) NOT NULL,
  motivo TEXT NOT NULL,
  cancelado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`

export async function asegurarCatalogoEnBD(): Promise<boolean> {
  if (inicializacionPromesa) return inicializacionPromesa

  inicializacionPromesa = (async () => {
    const client = await pool.connect()
    try {
      await client.query(DDL_SQL)

      // 1. Sedes
      const { rows: sedesCount } = await client.query<{ total: string }>(
        'SELECT COUNT(*)::text AS total FROM sedes'
      )
      if (Number(sedesCount[0].total) === 0) {
        for (const s of SEDES_SEED) {
          await client.query(
            `INSERT INTO sedes (nombre, ciudad, direccion, salas, formatos)
             VALUES ($1, $2, $3, $4, $5::jsonb)
             ON CONFLICT (nombre) DO NOTHING`,
            [s.nombre, s.ciudad, s.direccion, s.salas, JSON.stringify(s.formatos)]
          )
        }
      }

      // 2. Películas
      const { rows: pelisCount } = await client.query<{ total: string }>(
        'SELECT COUNT(*)::text AS total FROM peliculas'
      )
      if (Number(pelisCount[0].total) === 0) {
        for (const p of PELICULAS_SEED) {
          await client.query(
            `INSERT INTO peliculas
              (titulo, sinopsis, generos, duracion_min, clasificacion, tono, imagen, estado, es_estreno, formatos, fecha_estreno, director, reparto)
             VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13::jsonb)
             ON CONFLICT (titulo) DO NOTHING`,
            [
              p.titulo,
              p.sinopsis,
              JSON.stringify(p.generos),
              p.duracionMin,
              p.clasificacion,
              p.tono,
              p.imagen ?? null,
              p.estado,
              p.esEstreno,
              JSON.stringify(p.formatos),
              p.fechaEstreno ?? null,
              p.director ?? null,
              JSON.stringify(p.reparto ?? []),
            ]
          )
        }
      }

      // 3. Funciones (solo si está vacía la tabla)
      const { rows: funcsCount } = await client.query<{ total: string }>(
        'SELECT COUNT(*)::text AS total FROM funciones'
      )
      if (Number(funcsCount[0].total) === 0) {
        const { rows: sedesRows } = await client.query('SELECT * FROM sedes ORDER BY id')
        const { rows: pelisRows } = await client.query('SELECT * FROM peliculas ORDER BY id')
        const sedesDb = sedesRows.map(mapSede)
        const pelisDb = pelisRows.map(mapPelicula)
        const funciones = generarFuncionesSeed(pelisDb, sedesDb)
        for (const f of funciones) {
          await client.query(
            `INSERT INTO funciones (pelicula_id, sede_id, sala, fecha, hora, idioma, formato, precio)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [f.peliculaId, f.sedeId, f.sala, f.fecha, f.hora, f.idioma, f.formato, f.precio]
          )
        }
      }

      // 4. Confitería / Dulcería
      const { rows: confCount } = await client.query<{ total: string }>(
        'SELECT COUNT(*)::text AS total FROM productos_confiteria'
      )
      if (Number(confCount[0].total) === 0) {
        for (const prod of CONFITERIA_SEED) {
          await client.query(
            `INSERT INTO productos_confiteria
              (nombre, descripcion, categoria, precio, tono, imagen, destacado, disponible)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
             ON CONFLICT (nombre) DO NOTHING`,
            [
              prod.nombre,
              prod.descripcion,
              prod.categoria,
              prod.precio,
              prod.tono,
              prod.imagen ?? null,
              prod.destacado,
              prod.disponible,
            ]
          )
        }
      }

      // 5. Usuarios iniciales
      for (const u of USUARIOS_SEED) {
        await client.query(
          `INSERT INTO usuarios (id, nombre, correo, password_hash, rol)
           VALUES ($1,$2,$3,$4,$5)
           ON CONFLICT (correo) DO NOTHING`,
          [u.id, u.nombre, u.correo, u.passwordHash, u.rol]
        )
      }

      dbDisponible = true
      return true
    } catch (error) {
      dbDisponible = false
      inicializacionPromesa = null
      console.warn('Catálogo PostgreSQL no disponible aún; usando respaldo en memoria:', (error as Error).message)
      return false
    } finally {
      client.release()
    }
  })()

  return inicializacionPromesa
}

export function mapSede(row: Record<string, unknown>): SedeDTO {
  return {
    id: Number(row.id),
    nombre: String(row.nombre),
    ciudad: String(row.ciudad),
    direccion: String(row.direccion),
    salas: Number(row.salas),
    formatos: (row.formatos as SedeDTO['formatos']) ?? ['2D'],
  }
}

export function mapPelicula(row: Record<string, unknown>): PeliculaDTO {
  return {
    id: Number(row.id),
    titulo: String(row.titulo),
    sinopsis: String(row.sinopsis),
    generos: (row.generos as string[]) ?? [],
    duracionMin: Number(row.duracion_min),
    clasificacion: row.clasificacion as PeliculaDTO['clasificacion'],
    tono: Number(row.tono ?? 36),
    imagen: row.imagen ? String(row.imagen) : undefined,
    estado: row.estado as PeliculaDTO['estado'],
    esEstreno: Boolean(row.es_estreno),
    formatos: (row.formatos as PeliculaDTO['formatos']) ?? ['2D'],
    fechaEstreno: row.fecha_estreno ? String(row.fecha_estreno) : undefined,
    director: row.director ? String(row.director) : undefined,
    reparto: (row.reparto as string[]) ?? [],
  }
}

export function mapFuncion(row: Record<string, unknown>): FuncionDTO {
  return {
    id: Number(row.id),
    peliculaId: Number(row.pelicula_id),
    sedeId: Number(row.sede_id),
    sala: String(row.sala),
    fecha: String(row.fecha),
    hora: String(row.hora),
    idioma: row.idioma as FuncionDTO['idioma'],
    formato: row.formato as FuncionDTO['formato'],
    precio: Number(row.precio),
  }
}

export function mapProducto(row: Record<string, unknown>): ProductoConfiteriaDTO {
  return {
    id: Number(row.id),
    nombre: String(row.nombre),
    descripcion: String(row.descripcion),
    categoria: row.categoria as ProductoConfiteriaDTO['categoria'],
    precio: Number(row.precio),
    tono: Number(row.tono ?? 36),
    imagen: row.imagen ? String(row.imagen) : undefined,
    destacado: Boolean(row.destacado),
    disponible: Boolean(row.disponible),
  }
}

export function mapVentaConfiteria(row: Record<string, unknown>): VentaConfiteriaDTO {
  return {
    id: String(row.id),
    sedeId: row.sede_id === null || row.sede_id === undefined ? null : Number(row.sede_id),
    nombreCliente: String(row.nombre_cliente),
    items: (row.items as VentaConfiteriaDTO['items']) ?? [],
    total: Number(row.total),
    creadoEn:
      row.creado_en instanceof Date
        ? row.creado_en.toISOString()
        : String(row.creado_en ?? new Date().toISOString()),
  }
}

export function mapCancelacion(row: Record<string, unknown>): CancelacionDTO {
  return {
    id: String(row.id),
    boletoId: String(row.boleto_id),
    funcionId: String(row.funcion_id),
    asiento: String(row.asiento),
    nombreCliente: String(row.nombre_cliente),
    motivo: String(row.motivo),
    canceladoEn:
      row.cancelado_en instanceof Date
        ? row.cancelado_en.toISOString()
        : String(row.cancelado_en ?? new Date().toISOString()),
  }
}

/** Genera sesiones simples en memoria (token -> usuario) para /api/auth. */
export const sesionesActivas = new Map<
  string,
  { id: string; nombre: string; correo: string; rol: 'cliente' | 'admin' }
>()

export function crearTokenSesion(usuario: {
  id: string
  nombre: string
  correo: string
  rol: 'cliente' | 'admin'
}): string {
  const token = crypto.randomBytes(24).toString('hex')
  sesionesActivas.set(token, usuario)
  return token
}

/** Genera funciones automáticas para una nueva película en todas las sedes compatibles. */
export async function programarFuncionesParaPelicula(pelicula: PeliculaDTO): Promise<void> {
  if (pelicula.estado === 'proximamente') return
  const ok = await asegurarCatalogoEnBD()
  if (ok) {
    const { rows: sedesRows } = await pool.query('SELECT * FROM sedes ORDER BY id')
    const sedes = sedesRows.map(mapSede)
    const nuevas = generarFuncionesSeed([pelicula], sedes)
    for (const f of nuevas) {
      await pool.query(
        `INSERT INTO funciones (pelicula_id, sede_id, sala, fecha, hora, idioma, formato, precio)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [f.peliculaId, f.sedeId, f.sala, f.fecha, f.hora, f.idioma, f.formato, f.precio]
      )
    }
  } else {
    const nuevas = generarFuncionesSeed([pelicula], fallback.sedes)
    let nextId = fallback.funciones.reduce((max, f) => Math.max(max, f.id), 0) + 1
    for (const f of nuevas) {
      fallback.funciones.push({ id: nextId++, ...f })
    }
  }
}

