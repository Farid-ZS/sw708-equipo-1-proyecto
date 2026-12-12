import { Router } from 'express'
import { pool } from '../db.ts'
import { asegurarCatalogoEnBD, fallback, mapSede } from '../infrastructure/catalogo.db.ts'

export const salasRouter = Router()

salasRouter.get('/', async (req, res) => {
  try {
    const ok = await asegurarCatalogoEnBD()
    const sedes = ok
      ? (await pool.query('SELECT * FROM sedes ORDER BY id ASC')).rows.map(mapSede)
      : fallback.sedes

    const sedeFiltro = req.query.sedeId ? Number(req.query.sedeId) : undefined
    const salas = sedes
      .filter((s) => !sedeFiltro || s.id === sedeFiltro)
      .flatMap((s) =>
        Array.from({ length: s.salas }, (_, idx) => ({
          id: `${s.id}-S${idx + 1}`,
          sedeId: s.id,
          sedeNombre: s.nombre,
          nombre: `Sala ${idx + 1}`,
          capacidad: 80,
          formatos: s.formatos,
        }))
      )

    res.json({ status: 200, data: salas })
  } catch (error) {
    console.error('Error listando salas:', error)
    res.status(500).json({ status: 500, error: 'Error al listar salas' })
  }
})
