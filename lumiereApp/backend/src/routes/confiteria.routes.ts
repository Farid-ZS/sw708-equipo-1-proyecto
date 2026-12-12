import crypto from 'node:crypto'
import { Router } from 'express'
import { pool } from '../db.ts'
import {
  asegurarCatalogoEnBD,
  fallback,
  mapProducto,
  mapVentaConfiteria,
} from '../infrastructure/catalogo.db.ts'
import type {
  CategoriaConfiteria,
  ItemVentaConfiteria,
  ProductoConfiteriaDTO,
  VentaConfiteriaDTO,
} from '../data/seed.ts'

export const confiteriaRouter = Router()

confiteriaRouter.get('/productos', async (req, res) => {
  try {
    const ok = await asegurarCatalogoEnBD()
    let lista: ProductoConfiteriaDTO[] = ok
      ? (await pool.query('SELECT * FROM productos_confiteria ORDER BY destacado DESC, id ASC')).rows.map(
          mapProducto
        )
      : [...fallback.productos]

    if (typeof req.query.categoria === 'string' && req.query.categoria !== 'todos') {
      lista = lista.filter((p) => p.categoria === req.query.categoria)
    }
    if (req.query.destacado === 'true') {
      lista = lista.filter((p) => p.destacado)
    }
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const q = req.query.q.trim().toLowerCase()
      lista = lista.filter(
        (p) => p.nombre.toLowerCase().includes(q) || p.descripcion.toLowerCase().includes(q)
      )
    }

    res.json({ status: 200, data: lista })
  } catch (error) {
    console.error('Error listando confitería:', error)
    res.status(500).json({ status: 500, error: 'Error al listar productos de dulcería' })
  }
})

confiteriaRouter.post('/productos', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : ''
  const descripcion = typeof body.descripcion === 'string' ? body.descripcion.trim() : ''
  const categoria = (body.categoria ?? 'snacks') as CategoriaConfiteria
  const precio = Number(body.precio)
  const tono = Number.isFinite(Number(body.tono)) ? Number(body.tono) : 38
  const imagen = typeof body.imagen === 'string' && body.imagen.trim() ? body.imagen.trim() : undefined
  const destacado = Boolean(body.destacado ?? false)

  if (!nombre || !descripcion || !Number.isFinite(precio) || precio <= 0) {
    res.status(400).json({ status: 400, error: 'nombre, descripcion y precio (> 0) son obligatorios' })
    return
  }

  try {
    const ok = await asegurarCatalogoEnBD()
    let creado: ProductoConfiteriaDTO
    if (ok) {
      const { rows } = await pool.query(
        `INSERT INTO productos_confiteria (nombre, descripcion, categoria, precio, tono, imagen, destacado, disponible)
         VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE) RETURNING *`,
        [nombre, descripcion, categoria, precio, tono, imagen ?? null, destacado]
      )
      creado = mapProducto(rows[0])
    } else {
      const nextId = fallback.productos.reduce((m, p) => Math.max(m, p.id), 0) + 1
      creado = { id: nextId, nombre, descripcion, categoria, precio, tono, imagen, destacado, disponible: true }
      fallback.productos.push(creado)
    }
    res.status(201).json({ status: 201, data: creado })
  } catch (error) {
    console.error('Error creando producto de confitería:', error)
    res.status(500).json({ status: 500, error: 'Error al crear producto' })
  }
})

confiteriaRouter.get('/ventas', async (_req, res) => {
  try {
    const ok = await asegurarCatalogoEnBD()
    const data: VentaConfiteriaDTO[] = ok
      ? (await pool.query('SELECT * FROM ventas_confiteria ORDER BY creado_en DESC LIMIT 50')).rows.map(
          mapVentaConfiteria
        )
      : [...fallback.ventasConfiteria]
    res.json({ status: 200, data })
  } catch (error) {
    console.error('Error listando ventas de confitería:', error)
    res.status(500).json({ status: 500, error: 'Error al consultar pedidos de dulcería' })
  }
})

confiteriaRouter.post('/ventas', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const nombreCliente =
    typeof body.nombre_cliente === 'string'
      ? body.nombre_cliente.trim()
      : typeof body.nombreCliente === 'string'
        ? body.nombreCliente.trim()
        : ''
  const sedeId = body.sede_id ?? body.sedeId
  const rawItems = Array.isArray(body.items) ? body.items : []

  if (!nombreCliente) {
    res.status(400).json({ status: 400, error: 'Ingresa tu nombre para registrar el pedido' })
    return
  }
  if (rawItems.length === 0) {
    res.status(400).json({ status: 400, error: 'Debes agregar al menos un producto de dulcería' })
    return
  }

  try {
    const ok = await asegurarCatalogoEnBD()
    const catalogo: ProductoConfiteriaDTO[] = ok
      ? (await pool.query('SELECT * FROM productos_confiteria')).rows.map(mapProducto)
      : fallback.productos

    const items: ItemVentaConfiteria[] = []
    for (const raw of rawItems as Array<Record<string, unknown>>) {
      const productoId = Number(raw.productoId ?? raw.producto_id ?? raw.id)
      const cantidad = Number(raw.cantidad ?? 1)
      const prod = catalogo.find((p) => p.id === productoId)
      if (!prod || !Number.isInteger(cantidad) || cantidad <= 0) {
        res.status(400).json({ status: 400, error: `Producto o cantidad inválida (id: ${productoId})` })
        return
      }
      const subtotal = Number((prod.precio * cantidad).toFixed(2))
      items.push({
        productoId: prod.id,
        nombre: prod.nombre,
        cantidad,
        precioUnitario: prod.precio,
        subtotal,
      })
    }

    const total = Number(items.reduce((acc, it) => acc + it.subtotal, 0).toFixed(2))
    const id = crypto.randomUUID()
    const sedeIdNum = sedeId !== undefined && sedeId !== null && sedeId !== '' ? Number(sedeId) : null

    let venta: VentaConfiteriaDTO
    if (ok) {
      const { rows } = await pool.query(
        `INSERT INTO ventas_confiteria (id, sede_id, nombre_cliente, items, total)
         VALUES ($1,$2,$3,$4::jsonb,$5) RETURNING *`,
        [id, sedeIdNum, nombreCliente, JSON.stringify(items), total]
      )
      venta = mapVentaConfiteria(rows[0])
    } else {
      venta = {
        id,
        sedeId: sedeIdNum,
        nombreCliente,
        items,
        total,
        creadoEn: new Date().toISOString(),
      }
      fallback.ventasConfiteria.unshift(venta)
    }

    res.status(201).json({ status: 201, data: venta })
  } catch (error) {
    console.error('Error registrando venta de confitería:', error)
    res.status(500).json({ status: 500, error: 'Error al registrar compra de dulcería' })
  }
})
