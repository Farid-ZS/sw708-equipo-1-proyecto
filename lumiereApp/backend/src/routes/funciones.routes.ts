import { Router } from 'express'
import { pool } from '../db.ts'
import { asegurarCatalogoEnBD, fallback, mapFuncion } from '../infrastructure/catalogo.db.ts'
import type { Formato, FuncionDTO, Idioma } from '../data/seed.ts'

export const funcionesRouter = Router()

const FILAS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
const COLUMNAS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

funcionesRouter.get('/', async (req, res) => {
  try {
    const ok = await asegurarCatalogoEnBD()
    let lista: FuncionDTO[] = ok
      ? (await pool.query('SELECT * FROM funciones ORDER BY fecha ASC, hora ASC, id ASC')).rows.map(
          mapFuncion
        )
      : [...fallback.funciones]

    if (req.query.peliculaId) {
      const pid = Number(req.query.peliculaId)
      lista = lista.filter((f) => f.peliculaId === pid)
    }
    if (req.query.sedeId) {
      const sid = Number(req.query.sedeId)
      lista = lista.filter((f) => f.sedeId === sid)
    }
    if (typeof req.query.fecha === 'string' && req.query.fecha) {
      lista = lista.filter((f) => f.fecha === req.query.fecha)
    }

    res.json({ status: 200, data: lista })
  } catch (error) {
    console.error('Error listando funciones:', error)
    res.status(500).json({ status: 500, error: 'Error al consultar funciones' })
  }
})

funcionesRouter.get('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ status: 400, error: 'ID de función inválido' })
    return
  }

  try {
    const ok = await asegurarCatalogoEnBD()
    let funcion: FuncionDTO | undefined
    if (ok) {
      const { rows } = await pool.query('SELECT * FROM funciones WHERE id = $1', [id])
      funcion = rows[0] ? mapFuncion(rows[0]) : undefined
    } else {
      funcion = fallback.funciones.find((f) => f.id === id)
    }
    if (!funcion) {
      res.status(404).json({ status: 404, error: 'Función no encontrada' })
      return
    }
    res.json({ status: 200, data: funcion })
  } catch (error) {
    console.error('Error obteniendo función:', error)
    res.status(500).json({ status: 500, error: 'Error al consultar función' })
  }
})

/**
 * Devuelve el mapa completo de asientos (filas A–H, columnas 1–10)
 * consultando la tabla real `boletos` en PostgreSQL para saber cuáles están ocupados.
 */
funcionesRouter.get('/:id/asientos', async (req, res) => {
  const funcionIdParam = String(req.params.id)
  const clavesPosibles = [funcionIdParam, `FUNC-${funcionIdParam}`]

  try {
    const ocupados = new Set<string>()
    const ok = await asegurarCatalogoEnBD()
    if (ok) {
      const { rows } = await pool.query<{ asiento: string }>(
        'SELECT asiento FROM boletos WHERE funcion_id = ANY($1::text[])',
        [clavesPosibles]
      )
      for (const r of rows) ocupados.add(r.asiento.toUpperCase())
    }

    const asientos = FILAS.flatMap((fila) =>
      COLUMNAS.map((numero) => {
        const codigo = `${fila}${numero}`
        return {
          codigo,
          fila,
          numero,
          ocupado: ocupados.has(codigo),
        }
      })
    )

    res.json({
      status: 200,
      data: {
        funcionId: funcionIdParam,
        filas: FILAS,
        columnas: COLUMNAS,
        ocupados: [...ocupados],
        asientos,
        disponibles: asientos.length - ocupados.size,
        total: asientos.length,
      },
    })
  } catch (error) {
    console.error('Error obteniendo mapa de asientos:', error)
    res.status(500).json({ status: 500, error: 'Error al consultar asientos' })
  }
})

funcionesRouter.post('/', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const peliculaId = Number(body.peliculaId ?? body.pelicula_id)
  const sedeId = Number(body.sedeId ?? body.sede_id)
  const sala = typeof body.sala === 'string' && body.sala.trim() ? body.sala.trim() : 'Sala 1'
  const fecha = typeof body.fecha === 'string' ? body.fecha.trim() : ''
  const hora = typeof body.hora === 'string' ? body.hora.trim() : ''
  const idioma = (body.idioma ?? 'Doblada') as Idioma
  const formato = (body.formato ?? '2D') as Formato
  const precio = Number(body.precio ?? (formato === '3D' ? 28 : 21))

  if (!peliculaId || !sedeId || !fecha || !hora) {
    res.status(400).json({
      status: 400,
      error: 'peliculaId, sedeId, fecha y hora son obligatorios',
    })
    return
  }

  try {
    const ok = await asegurarCatalogoEnBD()
    let creada: FuncionDTO
    if (ok) {
      const { rows } = await pool.query(
        `INSERT INTO funciones (pelicula_id, sede_id, sala, fecha, hora, idioma, formato, precio)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [peliculaId, sedeId, sala, fecha, hora, idioma, formato, precio]
      )
      creada = mapFuncion(rows[0])
    } else {
      const nextId = fallback.funciones.reduce((m, f) => Math.max(m, f.id), 0) + 1
      creada = { id: nextId, peliculaId, sedeId, sala, fecha, hora, idioma, formato, precio }
      fallback.funciones.push(creada)
    }
    res.status(201).json({ status: 201, data: creada })
  } catch (error) {
    console.error('Error programando función:', error)
    res.status(500).json({ status: 500, error: 'Error al programar función' })
  }
})
