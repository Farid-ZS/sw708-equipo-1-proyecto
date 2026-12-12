import { Router } from 'express'
import { pool } from '../db.ts'
import { asegurarCatalogoEnBD } from '../infrastructure/catalogo.db.ts'

export const reportesRouter = Router()

reportesRouter.get('/ocupacion', async (_req, res) => {
  try {
    const ok = await asegurarCatalogoEnBD()
    if (!ok) {
      res.json({ status: 200, data: [] })
      return
    }
    const { rows } = await pool.query(`
      SELECT funcion_id, COUNT(*)::int AS ocupados
      FROM boletos
      GROUP BY funcion_id
      ORDER BY ocupados DESC
      LIMIT 25
    `)
    res.json({
      status: 200,
      data: rows.map((r) => ({
        funcionId: String(r.funcion_id),
        ocupados: Number(r.ocupados),
        capacidad: 80,
        porcentaje: Math.round((Number(r.ocupados) / 80) * 100),
      })),
    })
  } catch (error) {
    console.error('Error en reporte de ocupación:', error)
    res.status(500).json({ status: 500, error: 'Error al calcular ocupación' })
  }
})

reportesRouter.get('/recaudacion', async (_req, res) => {
  try {
    const ok = await asegurarCatalogoEnBD()
    if (!ok) {
      res.json({
        status: 200,
        data: { boletosVendidos: 0, recaudacionBoletos: 0, pedidosConfiteria: 0, recaudacionConfiteria: 0 },
      })
      return
    }
    const { rows: bRows } = await pool.query<{ total: string }>('SELECT COUNT(*)::text AS total FROM boletos')
    const { rows: cRows } = await pool.query<{ pedidos: string; suma: string }>(
      'SELECT COUNT(*)::text AS pedidos, COALESCE(SUM(total), 0)::text AS suma FROM ventas_confiteria'
    )
    const boletosVendidos = Number(bRows[0]?.total ?? 0)
    const recaudacionBoletos = Number((boletosVendidos * 22).toFixed(2))
    const pedidosConfiteria = Number(cRows[0]?.pedidos ?? 0)
    const recaudacionConfiteria = Number(Number(cRows[0]?.suma ?? 0).toFixed(2))

    res.json({
      status: 200,
      data: {
        boletosVendidos,
        recaudacionBoletos,
        pedidosConfiteria,
        recaudacionConfiteria,
        totalGeneral: Number((recaudacionBoletos + recaudacionConfiteria).toFixed(2)),
      },
    })
  } catch (error) {
    console.error('Error en reporte de recaudación:', error)
    res.status(500).json({ status: 500, error: 'Error al calcular recaudación' })
  }
})
