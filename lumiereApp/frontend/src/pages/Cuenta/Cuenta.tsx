import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/authContext.ts'
import { useCatalogo } from '../../context/catalogoContext.ts'
import { useSede } from '../../context/sedeContext.ts'
import type { Clasificacion, Formato, Pelicula } from '../../data/peliculas.mock.ts'
import { ApiError, api } from '../../services/api.ts'
import type { CategoriaConfiteria, ReporteRecaudacion } from '../../services/api.ts'
import styles from './Cuenta.module.scss'

export default function Cuenta() {
  const { usuario, cerrarSesion, abrirAcceso } = useAuth()
  const { peliculas, productos, recargar } = useCatalogo()
  const { sede, cambiarSede } = useSede()
  const navigate = useNavigate()

  const [recaudacion, setRecaudacion] = useState<ReporteRecaudacion | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Formulario nueva película (solo admin)
  const [titulo, setTitulo] = useState('')
  const [sinopsis, setSinopsis] = useState('')
  const [generosTexto, setGenerosTexto] = useState('Drama, Aventura')
  const [duracionMin, setDuracionMin] = useState('115')
  const [clasificacion, setClasificacion] = useState<Clasificacion>('M14')
  const [estado, setEstado] = useState<Pelicula['estado']>('cartelera')
  const [imagen, setImagen] = useState('')
  const [director, setDirector] = useState('')
  const [esEstreno, setEsEstreno] = useState(true)
  const [formato3D, setFormato3D] = useState(false)
  const [guardandoPeli, setGuardandoPeli] = useState(false)

  // Formulario nuevo producto de dulcería (solo admin)
  const [prodNombre, setProdNombre] = useState('')
  const [prodDesc, setProdDesc] = useState('')
  const [prodCat, setProdCat] = useState<CategoriaConfiteria>('combos')
  const [prodPrecio, setProdPrecio] = useState('29.90')
  const [guardandoProd, setGuardandoProd] = useState(false)

  const esAdmin = usuario?.rol === 'admin'

  useEffect(() => {
    if (esAdmin) {
      void api.obtenerRecaudacion().then(setRecaudacion).catch(() => {})
    }
  }, [esAdmin])

  if (!usuario) {
    return (
      <section className={styles.pagina}>
        <div className={styles.bloqueado}>
          <p className={styles.eyebrow}>Cuenta Lumiere</p>
          <h1>Inicia sesión para acceder a tu perfil</h1>
          <p className={styles.sub}>
            Desde tu cuenta puedes revisar tus reservas, pedidos de dulcería y cine favorito.
          </p>
          <button
            type="button"
            className={styles.btnPrimario}
            onClick={() => abrirAcceso('Inicia sesión para entrar a tu cuenta Lumiere.')}
          >
            Iniciar sesión o crear cuenta
          </button>
        </div>
      </section>
    )
  }

  const crearPelicula = async (e: FormEvent) => {
    e.preventDefault()
    setMensaje(null)
    setError(null)
    setGuardandoPeli(true)
    try {
      const formatos: Formato[] = formato3D ? ['2D', '3D'] : ['2D']
      const creada = await api.crearPelicula({
        titulo,
        sinopsis,
        generos: generosTexto
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean),
        duracionMin: Number(duracionMin),
        clasificacion,
        estado,
        esEstreno,
        formatos,
        imagen: imagen.trim() || undefined,
        director: director.trim() || undefined,
      })
      await recargar()
      setMensaje(`Película "${creada.titulo}" guardada en PostgreSQL con funciones generadas automáticamente.`)
      setTitulo('')
      setSinopsis('')
      setImagen('')
      setDirector('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo guardar la película')
    } finally {
      setGuardandoPeli(false)
    }
  }

  const eliminarPelicula = async (id: number, nombre: string) => {
    setMensaje(null)
    setError(null)
    try {
      await api.eliminarPelicula(id)
      await recargar()
      setMensaje(`Película "${nombre}" eliminada de PostgreSQL.`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar la película')
    }
  }

  const crearProducto = async (e: FormEvent) => {
    e.preventDefault()
    setMensaje(null)
    setError(null)
    setGuardandoProd(true)
    try {
      const creado = await api.crearProductoConfiteria({
        nombre: prodNombre,
        descripcion: prodDesc,
        categoria: prodCat,
        precio: Number(prodPrecio),
        destacado: prodCat === 'combos',
      })
      await recargar()
      setMensaje(`Producto "${creado.nombre}" agregado a Dulcería en PostgreSQL.`)
      setProdNombre('')
      setProdDesc('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo agregar el producto')
    } finally {
      setGuardandoProd(false)
    }
  }

  return (
    <section className={styles.pagina}>
      <header className={styles.cabecera}>
        <div>
          <p className={styles.eyebrow}>{esAdmin ? 'Cuenta Administradora' : 'Mi Cuenta Lumiere'}</p>
          <h1>Hola, {usuario.nombre}</h1>
          <p className={styles.sub}>{usuario.correo}</p>
        </div>

        <div className={styles.accionesTop}>
          <Link to="/mis-reservas" className={styles.btnSecundario}>
            Mis Reservas
          </Link>
          <button
            type="button"
            className={styles.btnSalir}
            onClick={async () => {
              await cerrarSesion()
              navigate('/')
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      {!esAdmin ? (
        <div className={styles.perfilGrid}>
          <article className={styles.panel}>
            <h2>Mi cine preferido</h2>
            <p className={styles.sub}>
              {sede ? `${sede.nombre} — ${sede.direccion}` : 'Aún no has elegido una sede favorita.'}
            </p>
            <button type="button" className={styles.btnSecundario} onClick={cambiarSede} style={{ marginTop: '1rem' }}>
              {sede ? 'Cambiar de cine' : 'Elegir cine'}
            </button>
          </article>

          <article className={styles.panel}>
            <h2>Accesos rápidos</h2>
            <p className={styles.sub}>Gestiona tus entradas o arma tu combo para la próxima función.</p>
            <div className={styles.accionesTop} style={{ marginTop: '1rem' }}>
              <Link to="/peliculas" className={styles.btnPrimario}>
                Ver Cartelera
              </Link>
              <Link to="/dulceria" className={styles.btnSecundario}>
                Ir a Dulcería
              </Link>
            </div>
          </article>
        </div>
      ) : (
        <>
          {recaudacion && (
            <div className={styles.metricas}>
              <article>
                <span>Películas en BD</span>
                <strong>{peliculas.length}</strong>
              </article>
              <article>
                <span>Productos Dulcería</span>
                <strong>{productos.length}</strong>
              </article>
              <article>
                <span>Boletos vendidos</span>
                <strong>{recaudacion.boletosVendidos}</strong>
              </article>
              <article>
                <span>Recaudación total</span>
                <strong>S/ {recaudacion.totalGeneral.toFixed(2)}</strong>
              </article>
            </div>
          )}

          {mensaje && <p className={styles.ok}>{mensaje}</p>}
          {error && <p className={styles.err}>{error}</p>}

          <div className={styles.gridForms}>
            <section className={styles.panel}>
              <h2>Agregar película a PostgreSQL</h2>
              <p className={styles.sub}>Al crearla en cartelera o preventa, se programan horarios en los cines automáticamente.</p>

              <form className={styles.form} onSubmit={crearPelicula}>
                <label>
                  Título
                  <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej. Sombras de Lima" required />
                </label>
                <label>
                  Sinopsis
                  <textarea
                    rows={3}
                    value={sinopsis}
                    onChange={(e) => setSinopsis(e.target.value)}
                    placeholder="Breve descripción de la historia…"
                    required
                  />
                </label>
                <div className={styles.doble}>
                  <label>
                    Géneros (separados por coma)
                    <input value={generosTexto} onChange={(e) => setGenerosTexto(e.target.value)} required />
                  </label>
                  <label>
                    Duración (min)
                    <input
                      type="number"
                      min={30}
                      max={300}
                      value={duracionMin}
                      onChange={(e) => setDuracionMin(e.target.value)}
                      required
                    />
                  </label>
                </div>
                <div className={styles.doble}>
                  <label>
                    Clasificación
                    <select value={clasificacion} onChange={(e) => setClasificacion(e.target.value as Clasificacion)}>
                      <option value="APT">APT</option>
                      <option value="M14">M14</option>
                      <option value="M18">M18</option>
                      <option value="R">R</option>
                    </select>
                  </label>
                  <label>
                    Estado
                    <select value={estado} onChange={(e) => setEstado(e.target.value as Pelicula['estado'])}>
                      <option value="cartelera">En cartelera</option>
                      <option value="preventa">Preventa</option>
                      <option value="proximamente">Próximamente</option>
                    </select>
                  </label>
                </div>
                <label>
                  URL de póster (opcional)
                  <input
                    type="url"
                    value={imagen}
                    onChange={(e) => setImagen(e.target.value)}
                    placeholder="https://... (si lo dejas vacío se genera póster Art Deco)"
                  />
                </label>
                <label>
                  Director (opcional)
                  <input value={director} onChange={(e) => setDirector(e.target.value)} placeholder="Nombre del director" />
                </label>
                <div className={styles.checks}>
                  <label className={styles.check}>
                    <input type="checkbox" checked={esEstreno} onChange={(e) => setEsEstreno(e.target.checked)} />
                    Marcar como Estreno
                  </label>
                  <label className={styles.check}>
                    <input type="checkbox" checked={formato3D} onChange={(e) => setFormato3D(e.target.checked)} />
                    Disponible en 3D
                  </label>
                </div>

                <button type="submit" className={styles.btnPrimario} disabled={guardandoPeli}>
                  {guardandoPeli ? 'Guardando…' : 'Guardar película en BD'}
                </button>
              </form>
            </section>

            <section className={styles.panel}>
              <h2>Agregar producto a Dulcería</h2>
              <p className={styles.sub}>Aparece al instante en el catálogo y en las ruletas de dulcería.</p>

              <form className={styles.form} onSubmit={crearProducto}>
                <label>
                  Nombre del producto o combo
                  <input
                    value={prodNombre}
                    onChange={(e) => setProdNombre(e.target.value)}
                    placeholder="Ej. Combo Estreno VIP"
                    required
                  />
                </label>
                <label>
                  Descripción
                  <textarea
                    rows={3}
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Qué incluye el combo o snack…"
                    required
                  />
                </label>
                <div className={styles.doble}>
                  <label>
                    Categoría
                    <select value={prodCat} onChange={(e) => setProdCat(e.target.value as CategoriaConfiteria)}>
                      <option value="combos">Combos</option>
                      <option value="canchita">Canchita</option>
                      <option value="bebidas">Bebidas</option>
                      <option value="snacks">Dulces y Snacks</option>
                    </select>
                  </label>
                  <label>
                    Precio (S/)
                    <input
                      type="number"
                      step="0.10"
                      min={1}
                      value={prodPrecio}
                      onChange={(e) => setProdPrecio(e.target.value)}
                      required
                    />
                  </label>
                </div>

                <button type="submit" className={styles.btnPrimario} disabled={guardandoProd}>
                  {guardandoProd ? 'Guardando…' : 'Agregar a Dulcería'}
                </button>
              </form>

              <div className={styles.catalogoLista}>
                <h3>Películas actuales en BD ({peliculas.length})</h3>
                <ul>
                  {peliculas.map((p) => (
                    <li key={p.id}>
                      <span>
                        <strong>{p.titulo}</strong> ({p.estado})
                      </span>
                      <button
                        type="button"
                        className={styles.eliminarBtn}
                        onClick={() => void eliminarPelicula(p.id, p.titulo)}
                      >
                        Eliminar
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        </>
      )}
    </section>
  )
}
