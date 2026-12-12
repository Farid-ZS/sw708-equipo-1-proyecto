import crypto from 'node:crypto'
import { Router } from 'express'
import { pool } from '../db.ts'
import { hashPassword, type UsuarioPublicoDTO } from '../data/seed.ts'
import {
  asegurarCatalogoEnBD,
  crearTokenSesion,
  fallback,
  sesionesActivas,
} from '../infrastructure/catalogo.db.ts'

export const authRouter = Router()

function extraerToken(authHeader?: string): string | null {
  if (!authHeader) return null
  return authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim()
}

authRouter.post('/register', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : ''
  const correo = typeof body.correo === 'string' ? body.correo.trim().toLowerCase() : ''
  const clave = typeof body.clave === 'string' ? body.clave : ''

  if (!nombre || !correo || clave.length < 6) {
    res.status(400).json({
      status: 400,
      error: 'Nombre, correo válido y contraseña (mínimo 6 caracteres) son obligatorios',
    })
    return
  }

  const id = crypto.randomUUID()
  const passwordHash = hashPassword(clave)

  try {
    const ok = await asegurarCatalogoEnBD()
    let usuario: UsuarioPublicoDTO
    if (ok) {
      const { rows } = await pool.query(
        `INSERT INTO usuarios (id, nombre, correo, password_hash, rol)
         VALUES ($1,$2,$3,$4,'cliente')
         RETURNING id, nombre, correo, rol, creado_en`,
        [id, nombre, correo, passwordHash]
      )
      const r = rows[0]
      usuario = {
        id: String(r.id),
        nombre: String(r.nombre),
        correo: String(r.correo),
        rol: r.rol === 'admin' ? 'admin' : 'cliente',
        creadoEn: r.creado_en instanceof Date ? r.creado_en.toISOString() : String(r.creado_en),
      }
    } else {
      if (fallback.usuarios.some((u) => u.correo === correo)) {
        res.status(409).json({ status: 409, error: 'Ya existe una cuenta registrada con ese correo' })
        return
      }
      const creadoEn = new Date().toISOString()
      fallback.usuarios.push({ id, nombre, correo, passwordHash, rol: 'cliente', creadoEn })
      usuario = { id, nombre, correo, rol: 'cliente', creadoEn }
    }

    const token = crearTokenSesion({
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
    })

    res.status(201).json({ status: 201, data: { token, usuario } })
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === '23505') {
      res.status(409).json({ status: 409, error: 'Ya existe una cuenta registrada con ese correo' })
      return
    }
    console.error('Error registrando usuario:', error)
    res.status(500).json({ status: 500, error: 'Error al crear la cuenta' })
  }
})

authRouter.post('/login', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const correo = typeof body.correo === 'string' ? body.correo.trim().toLowerCase() : ''
  const clave = typeof body.clave === 'string' ? body.clave : ''

  if (!correo || !clave) {
    res.status(400).json({ status: 400, error: 'Ingresa tu correo y contraseña' })
    return
  }

  const hashBuscado = hashPassword(clave)

  try {
    const ok = await asegurarCatalogoEnBD()
    let encontrado:
      | { id: string; nombre: string; correo: string; passwordHash: string; rol: 'cliente' | 'admin'; creadoEn: string }
      | undefined

    if (ok) {
      const { rows } = await pool.query(
        'SELECT id, nombre, correo, password_hash, rol, creado_en FROM usuarios WHERE correo = $1',
        [correo]
      )
      if (rows[0]) {
        encontrado = {
          id: String(rows[0].id),
          nombre: String(rows[0].nombre),
          correo: String(rows[0].correo),
          passwordHash: String(rows[0].password_hash),
          rol: rows[0].rol === 'admin' ? 'admin' : 'cliente',
          creadoEn:
            rows[0].creado_en instanceof Date
              ? rows[0].creado_en.toISOString()
              : String(rows[0].creado_en),
        }
      }
    } else {
      encontrado = fallback.usuarios.find((u) => u.correo === correo)
    }

    if (!encontrado || encontrado.passwordHash !== hashBuscado) {
      res.status(401).json({ status: 401, error: 'Correo o contraseña incorrectos' })
      return
    }

    const usuario: UsuarioPublicoDTO = {
      id: encontrado.id,
      nombre: encontrado.nombre,
      correo: encontrado.correo,
      rol: encontrado.rol,
      creadoEn: encontrado.creadoEn,
    }
    const token = crearTokenSesion({
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
    })

    res.json({ status: 200, data: { token, usuario } })
  } catch (error) {
    console.error('Error iniciando sesión:', error)
    res.status(500).json({ status: 500, error: 'Error al iniciar sesión' })
  }
})

authRouter.post('/logout', (req, res) => {
  const token = extraerToken(req.headers.authorization)
  if (token) sesionesActivas.delete(token)
  res.json({ status: 200, ok: true })
})

authRouter.get('/me', (req, res) => {
  const token = extraerToken(req.headers.authorization)
  if (!token || !sesionesActivas.has(token)) {
    res.status(401).json({ status: 401, error: 'Sesión no válida o expirada' })
    return
  }
  res.json({ status: 200, data: sesionesActivas.get(token) })
})
