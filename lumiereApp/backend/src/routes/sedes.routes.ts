import { Router } from 'express'
import { pool } from '../db.ts'
import { asegurarCatalogoEnBD, fallback, mapSede } from '../infrastructure/catalogo.db.ts'
import type { Formato, SedeDTO } from '../data/seed.ts'

export const sedesRouter = Router()

sedesRouter.get('/', async (_req, res) => {
  try {
    const ok = await asegurarCatalogoEnBD()
    const data: SedeDTO[] = ok
      ? (await pool.query('SELECT * FROM sedes ORDER BY id ASC')).rows.map(mapSede)
      : [...fallback.sedes]
    res.json({ status: 200, data })
  } catch (error) {
    console.error('Error listando sedes:', error)
    res.status(500).json({ status: 500, error: 'Error al listar sedes' })
  }
})

sedesRouter.get('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ status: 400, error: 'ID de sede inválido' })
    return
  }
  try {
    const ok = await asegurarCatalogoEnBD()
    const sede = ok
      ? (await pool.query('SELECT * FROM sedes WHERE id = $1', [id])).rows[0]
      : fallback.sedes.find((s) => s.id === id)
    if (!sede) {
      res.status(404).json({ status: 404, error: 'Sede no encontrada' })
      return
    }
    res.json({ status: 200, data: ok ? mapSede(sede as Record<string, unknown>) : sede })
  } catch (error) {
    console.error('Error obteniendo sede:', error)
    res.status(500).json({ status: 500, error: 'Error al consultar la sede' })
  }
})

sedesRouter.post('/', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : ''
  const ciudad = typeof body.ciudad === 'string' ? body.ciudad.trim() : 'Lima'
  const direccion = typeof body.direccion === 'string' ? body.direccion.trim() : ''
  const salas = Number(body.salas ?? 6)
  const formatos: Formato[] =
    Array.isArray(body.formatos) && body.formatos.length > 0
      ? (body.formatos.filter((f) => f === '2D' || f === '3D') as Formato[])
      : ['2D']

  if (!nombre || !direccion) {
    res.status(400).json({ status: 400, error: 'nombre y direccion son obligatorios' })
    return
  }
  try {
    const ok = await asegurarCatalogoEnBD()
    let creada: SedeDTO
    if (ok) {
      const { rows } = await pool.query(
        `INSERT INTO sedes (nombre, ciudad, direccion, salas, formatos)
         VALUES ($1,$2,$3,$4,$5::jsonb) RETURNING *`,
        [nombre, ciudad, direccion, salas, JSON.stringify(formatos)]
      )
      creada = mapSede(rows[0])
    } else {
      const nextId = fallback.sedes.reduce((m, s) => Math.max(m, s.id), 0) + 1
      creada = { id: nextId, nombre, ciudad, direccion, salas, formatos }
      fallback.sedes.push(creada)
    }
    res.status(201).json({ status: 201, data: creada })
  } catch (error) {
    console.error('Error creando sede:', error)
    res.status(500).json({ status: 500, error: 'Error al crear la sede' })
  }
})
