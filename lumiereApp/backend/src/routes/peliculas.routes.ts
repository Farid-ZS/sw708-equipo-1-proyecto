import { Router } from 'express'
import { pool } from '../db.ts'
import {
  asegurarCatalogoEnBD,
  fallback,
  mapPelicula,
  programarFuncionesParaPelicula,
} from '../infrastructure/catalogo.db.ts'
import type { Clasificacion, EstadoPelicula, Formato, PeliculaDTO } from '../data/seed.ts'

export const peliculasRouter = Router()

const ESTADOS_VALIDOS: EstadoPelicula[] = ['cartelera', 'preventa', 'proximamente']
const CLASIFICACIONES_VALIDAS: Clasificacion[] = ['APT', 'M14', 'M18', 'R']

peliculasRouter.get('/', async (req, res) => {
  try {
    const ok = await asegurarCatalogoEnBD()
    let lista: PeliculaDTO[]
    if (ok) {
      const { rows } = await pool.query('SELECT * FROM peliculas ORDER BY id ASC')
      lista = rows.map(mapPelicula)
    } else {
      lista = [...fallback.peliculas]
    }

    const estado = typeof req.query.estado === 'string' ? req.query.estado : undefined
    const genero = typeof req.query.genero === 'string' ? req.query.genero.toLowerCase() : undefined
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : undefined

    if (estado) lista = lista.filter((p) => p.estado === estado)
    if (genero) lista = lista.filter((p) => p.generos.some((g) => g.toLowerCase() === genero))
    if (q) {
      lista = lista.filter(
        (p) =>
          p.titulo.toLowerCase().includes(q) ||
          p.sinopsis.toLowerCase().includes(q) ||
          (p.director?.toLowerCase().includes(q) ?? false)
      )
    }

    res.json({ status: 200, data: lista })
  } catch (error) {
    console.error('Error listando películas:', error)
    res.status(500).json({ status: 500, error: 'Error al consultar la cartelera' })
  }
})

peliculasRouter.get('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ status: 400, error: 'ID de película inválido' })
    return
  }

  try {
    const ok = await asegurarCatalogoEnBD()
    let pelicula: PeliculaDTO | undefined
    if (ok) {
      const { rows } = await pool.query('SELECT * FROM peliculas WHERE id = $1', [id])
      pelicula = rows[0] ? mapPelicula(rows[0]) : undefined
    } else {
      pelicula = fallback.peliculas.find((p) => p.id === id)
    }

    if (!pelicula) {
      res.status(404).json({ status: 404, error: 'Película no encontrada' })
      return
    }
    res.json({ status: 200, data: pelicula })
  } catch (error) {
    console.error('Error obteniendo película:', error)
    res.status(500).json({ status: 500, error: 'Error al consultar la película' })
  }
})

peliculasRouter.post('/', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const titulo = typeof body.titulo === 'string' ? body.titulo.trim() : ''
  const sinopsis = typeof body.sinopsis === 'string' ? body.sinopsis.trim() : ''
  const duracionMin = Number(body.duracionMin ?? body.duracion_min ?? 0)
  const clasificacion = (body.clasificacion ?? 'APT') as Clasificacion
  const estado = (body.estado ?? 'cartelera') as EstadoPelicula

  if (!titulo || !sinopsis || !Number.isFinite(duracionMin) || duracionMin < 30) {
    res.status(400).json({
      status: 400,
      error: 'titulo, sinopsis y duracionMin (>= 30) son obligatorios',
    })
    return
  }
  if (!ESTADOS_VALIDOS.includes(estado)) {
    res.status(400).json({ status: 400, error: 'Estado de película inválido' })
    return
  }
  if (!CLASIFICACIONES_VALIDAS.includes(clasificacion)) {
    res.status(400).json({ status: 400, error: 'Clasificación inválida (APT, M14, M18, R)' })
    return
  }

  const generos = Array.isArray(body.generos)
    ? body.generos.map(String).filter(Boolean)
    : typeof body.generos === 'string'
      ? body.generos.split(',').map((g) => g.trim()).filter(Boolean)
      : ['Drama']

  const formatos: Formato[] =
    Array.isArray(body.formatos) && body.formatos.length > 0
      ? (body.formatos.filter((f) => f === '2D' || f === '3D') as Formato[])
      : ['2D']

  const tono = Number.isFinite(Number(body.tono)) ? Number(body.tono) : Math.floor(Math.random() * 360)
  const imagen = typeof body.imagen === 'string' && body.imagen.trim() ? body.imagen.trim() : undefined
  const esEstreno = Boolean(body.esEstreno ?? body.es_estreno ?? false)
  const fechaEstreno =
    typeof (body.fechaEstreno ?? body.fecha_estreno) === 'string' &&
    String(body.fechaEstreno ?? body.fecha_estreno).trim()
      ? String(body.fechaEstreno ?? body.fecha_estreno).trim()
      : undefined
  const director = typeof body.director === 'string' && body.director.trim() ? body.director.trim() : undefined
  const reparto = Array.isArray(body.reparto)
    ? body.reparto.map(String).filter(Boolean)
    : typeof body.reparto === 'string'
      ? body.reparto.split(',').map((r) => r.trim()).filter(Boolean)
      : []

  try {
    const ok = await asegurarCatalogoEnBD()
    let creada: PeliculaDTO
    if (ok) {
      const { rows } = await pool.query(
        `INSERT INTO peliculas
          (titulo, sinopsis, generos, duracion_min, clasificacion, tono, imagen, estado, es_estreno, formatos, fecha_estreno, director, reparto)
         VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13::jsonb)
         RETURNING *`,
        [
          titulo,
          sinopsis,
          JSON.stringify(generos),
          duracionMin,
          clasificacion,
          tono,
          imagen ?? null,
          estado,
          esEstreno,
          JSON.stringify(formatos),
          fechaEstreno ?? null,
          director ?? null,
          JSON.stringify(reparto),
        ]
      )
      creada = mapPelicula(rows[0])
    } else {
      const nextId = fallback.peliculas.reduce((m, p) => Math.max(m, p.id), 0) + 1
      creada = {
        id: nextId,
        titulo,
        sinopsis,
        generos,
        duracionMin,
        clasificacion,
        tono,
        imagen,
        estado,
        esEstreno,
        formatos,
        fechaEstreno,
        director,
        reparto,
      }
      fallback.peliculas.push(creada)
    }

    // Genera horarios iniciales automáticamente si está en cartelera o preventa
    await programarFuncionesParaPelicula(creada)

    res.status(201).json({ status: 201, data: creada })
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === '23505') {
      res.status(409).json({ status: 409, error: 'Ya existe una película con ese título' })
      return
    }
    console.error('Error creando película:', error)
    res.status(500).json({ status: 500, error: 'Error al registrar la película' })
  }
})

peliculasRouter.put('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ status: 400, error: 'ID inválido' })
    return
  }
  const body = (req.body ?? {}) as Record<string, unknown>

  try {
    const ok = await asegurarCatalogoEnBD()
    if (ok) {
      const { rows: actualRows } = await pool.query('SELECT * FROM peliculas WHERE id = $1', [id])
      if (!actualRows[0]) {
        res.status(404).json({ status: 404, error: 'Película no encontrada' })
        return
      }
      const actual = mapPelicula(actualRows[0])
      const { rows } = await pool.query(
        `UPDATE peliculas SET
          titulo = $2,
          sinopsis = $3,
          estado = $4,
          es_estreno = $5,
          imagen = $6
         WHERE id = $1 RETURNING *`,
        [
          id,
          typeof body.titulo === 'string' ? body.titulo.trim() : actual.titulo,
          typeof body.sinopsis === 'string' ? body.sinopsis.trim() : actual.sinopsis,
          typeof body.estado === 'string' ? body.estado : actual.estado,
          body.esEstreno !== undefined ? Boolean(body.esEstreno) : actual.esEstreno,
          body.imagen !== undefined ? (body.imagen ? String(body.imagen) : null) : actual.imagen ?? null,
        ]
      )
      res.json({ status: 200, data: mapPelicula(rows[0]) })
    } else {
      const idx = fallback.peliculas.findIndex((p) => p.id === id)
      if (idx === -1) {
        res.status(404).json({ status: 404, error: 'Película no encontrada' })
        return
      }
      fallback.peliculas[idx] = { ...fallback.peliculas[idx], ...(body as Partial<PeliculaDTO>), id }
      res.json({ status: 200, data: fallback.peliculas[idx] })
    }
  } catch (error) {
    console.error('Error actualizando película:', error)
    res.status(500).json({ status: 500, error: 'Error al actualizar película' })
  }
})

peliculasRouter.delete('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ status: 400, error: 'ID inválido' })
    return
  }

  try {
    const ok = await asegurarCatalogoEnBD()
    if (ok) {
      const { rowCount } = await pool.query('DELETE FROM peliculas WHERE id = $1', [id])
      if (!rowCount) {
        res.status(404).json({ status: 404, error: 'Película no encontrada' })
        return
      }
    } else {
      const idx = fallback.peliculas.findIndex((p) => p.id === id)
      if (idx === -1) {
        res.status(404).json({ status: 404, error: 'Película no encontrada' })
        return
      }
      fallback.peliculas.splice(idx, 1)
    }
    res.json({ status: 200, ok: true })
  } catch (error) {
    console.error('Error eliminando película:', error)
    res.status(500).json({ status: 500, error: 'Error al eliminar película' })
  }
})
