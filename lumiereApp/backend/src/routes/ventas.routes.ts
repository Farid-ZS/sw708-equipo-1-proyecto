import { Router } from 'express'
import { pool } from '../db.ts'
import { asegurarCatalogoEnBD, fallback, mapVentaConfiteria } from '../infrastructure/catalogo.db.ts'

export const ventasRouter = Router()

ventasRouter.get('/', async (_req, res) => {
  try {
    const ok = await asegurarCatalogoEnBD()
    if (!ok) {
      res.json({
        status: 200,
        data: { boletos: [], confiteria: fallback.ventasConfiteria },
      })
      return
    }
    const { rows: boletos } = await pool.query(
      'SELECT id, funcion_id, asiento, nombre_cliente, reservado_en FROM boletos ORDER BY reservado_en DESC LIMIT 50'
    )
    const { rows: confiteria } = await pool.query(
      'SELECT * FROM ventas_confiteria ORDER BY creado_en DESC LIMIT 50'
    )
    res.json({
      status: 200,
      data: {
        boletos,
        confiteria: confiteria.map(mapVentaConfiteria),
      },
    })
  } catch (error) {
    console.error('Error listando ventas:', error)
    res.status(500).json({ status: 500, error: 'Error al listar ventas' })
  }
})
