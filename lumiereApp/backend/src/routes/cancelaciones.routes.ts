import crypto from 'node:crypto'
import { Router } from 'express'
import { pool } from '../db.ts'
import {
  asegurarCatalogoEnBD,
  fallback,
  mapCancelacion,
} from '../infrastructure/catalogo.db.ts'

export const cancelacionesRouter = Router()

cancelacionesRouter.get('/', async (_req, res) => {
  try {
    const ok = await asegurarCatalogoEnBD()
    const data = ok
      ? (await pool.query('SELECT * FROM cancelaciones ORDER BY cancelado_en DESC LIMIT 50')).rows.map(
          mapCancelacion
        )
      : [...fallback.cancelaciones]
    res.json({ status: 200, data })
  } catch (error) {
    console.error('Error listando cancelaciones:', error)
    res.status(500).json({ status: 500, error: 'Error al listar cancelaciones' })
  }
})

cancelacionesRouter.post('/', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const boletoId = typeof body.boletoId === 'string' ? body.boletoId : String(body.boleto_id ?? '')
  const motivo =
    typeof body.motivo === 'string' && body.motivo.trim()
      ? body.motivo.trim()
      : 'Solicitud del cliente'

  if (!boletoId) {
    res.status(400).json({ status: 400, error: 'boletoId es obligatorio' })
    return
  }

  try {
    const ok = await asegurarCatalogoEnBD()
    if (!ok) {
      res.status(503).json({ status: 503, error: 'Base de datos no disponible' })
      return
    }
    const { rows } = await pool.query(
      'DELETE FROM boletos WHERE id = $1 RETURNING id, funcion_id, asiento, nombre_cliente',
      [boletoId]
    )
    if (!rows[0]) {
      res.status(404).json({ status: 404, error: 'Boleto no encontrado' })
      return
    }
    const r = rows[0]
    const cancelacionId = crypto.randomUUID()
    const { rows: cRows } = await pool.query(
      `INSERT INTO cancelaciones (id, boleto_id, funcion_id, asiento, nombre_cliente, motivo)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [cancelacionId, r.id, r.funcion_id, r.asiento, r.nombre_cliente, motivo]
    )
    res.status(201).json({ status: 201, data: mapCancelacion(cRows[0]) })
  } catch (error) {
    console.error('Error registrando cancelación:', error)
    res.status(500).json({ status: 500, error: 'Error al cancelar el boleto' })
  }
})
