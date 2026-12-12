import crypto from 'node:crypto'
import { Router } from 'express'
import { pool } from '../db.ts'
import { PostgresBoletoRepository } from '@lumiere/reservas/postgres'
import {
  type BoletoRepository,
  type PublicadorDeEventos,
  ReservarBoletoUseCase,
} from '@lumiere/reservas'
import { ReservasController, exigirJson } from '@lumiere/reservas/http'
import { bus } from '../composicion.ts'
import { BoletoRepositoryConCircuitBreaker } from '../infrastructure/resiliencia.ts'
import { asegurarCatalogoEnBD } from '../infrastructure/catalogo.db.ts'

export function crearReservasRouter(
  repo: BoletoRepository = new BoletoRepositoryConCircuitBreaker(
    new PostgresBoletoRepository(pool)
  ),
  publicador: PublicadorDeEventos = bus
): Router {
  const router = Router()
  const useCase = new ReservarBoletoUseCase(repo, publicador)
  const controller = new ReservasController(useCase)

  // Endpoints funcionales de la rodaja vertical (contrato OpenAPI intacto):
  router.post('/', exigirJson, controller.reservar)
  router.post('/reservar', exigirJson, controller.reservar)

  // Listar reservas confirmadas (para "Mis Reservas" y auditoría):
  router.get('/', async (req, res) => {
    try {
      const ok = await asegurarCatalogoEnBD()
      if (!ok) {
        res.json({ status: 200, data: [] })
        return
      }
      const funcionId = typeof req.query.funcion_id === 'string' ? req.query.funcion_id.trim() : ''
      const cliente = typeof req.query.cliente === 'string' ? req.query.cliente.trim().toLowerCase() : ''

      let sql = 'SELECT id, funcion_id, asiento, nombre_cliente, reservado_en FROM boletos'
      const params: unknown[] = []
      const where: string[] = []

      if (funcionId) {
        params.push(funcionId)
        where.push(`funcion_id = $${params.length}`)
      }
      if (cliente) {
        params.push(`%${cliente}%`)
        where.push(`LOWER(nombre_cliente) LIKE $${params.length}`)
      }
      if (where.length > 0) sql += ` WHERE ${where.join(' AND ')}`
      sql += ' ORDER BY reservado_en DESC LIMIT 100'

      const { rows } = await pool.query(sql, params)
      const data = rows.map((r) => ({
        id: String(r.id),
        funcion_id: String(r.funcion_id),
        asiento: String(r.asiento),
        nombre_cliente: String(r.nombre_cliente),
        reservado_en:
          r.reservado_en instanceof Date ? r.reservado_en.toISOString() : String(r.reservado_en),
      }))
      res.json({ status: 200, data })
    } catch (error) {
      console.error('Error listando reservas:', error)
      res.status(500).json({ status: 500, error: 'Error al consultar las reservas' })
    }
  })

  // Detalle de una reserva:
  router.get('/:id', async (req, res) => {
    try {
      const { rows } = await pool.query(
        'SELECT id, funcion_id, asiento, nombre_cliente, reservado_en FROM boletos WHERE id = $1',
        [req.params.id]
      )
      if (!rows[0]) {
        res.status(404).json({ status: 404, error: 'Reserva no encontrada' })
        return
      }
      const r = rows[0]
      res.json({
        status: 200,
        data: {
          id: String(r.id),
          funcion_id: String(r.funcion_id),
          asiento: String(r.asiento),
          nombre_cliente: String(r.nombre_cliente),
          reservado_en:
            r.reservado_en instanceof Date ? r.reservado_en.toISOString() : String(r.reservado_en),
        },
      })
    } catch (error) {
      console.error('Error consultando reserva:', error)
      res.status(500).json({ status: 500, error: 'Error al consultar la reserva' })
    }
  })

  // Liberar / cancelar una reserva y registrar motivo en cancelaciones:
  router.delete('/:id', async (req, res) => {
    const motivo =
      typeof (req.body as { motivo?: string } | undefined)?.motivo === 'string' &&
      (req.body as { motivo?: string }).motivo?.trim()
        ? (req.body as { motivo: string }).motivo.trim()
        : 'Cancelado por el cliente'

    try {
      await asegurarCatalogoEnBD()
      const { rows } = await pool.query(
        'DELETE FROM boletos WHERE id = $1 RETURNING id, funcion_id, asiento, nombre_cliente',
        [req.params.id]
      )
      if (!rows[0]) {
        res.status(404).json({ status: 404, error: 'Reserva no encontrada' })
        return
      }
      const r = rows[0]
      await pool.query(
        `INSERT INTO cancelaciones (id, boleto_id, funcion_id, asiento, nombre_cliente, motivo)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [crypto.randomUUID(), r.id, r.funcion_id, r.asiento, r.nombre_cliente, motivo]
      )
      res.json({ status: 200, ok: true, liberado: { id: r.id, asiento: r.asiento } })
    } catch (error) {
      console.error('Error liberando reserva:', error)
      res.status(500).json({ status: 500, error: 'Error al liberar la reserva' })
    }
  })

  return router
}

export const reservasRouter = crearReservasRouter()
