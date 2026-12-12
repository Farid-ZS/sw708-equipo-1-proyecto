import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { BoletoDigital } from '../../components/BoletoDigital/BoletoDigital.tsx'
import { IconoCategoria } from '../../components/DulceriaCard/DulceriaCard.tsx'
import { FormPago } from '../../components/FormPago/FormPago.tsx'
import { MapaSala, asientosSueltos, esAccesible } from '../../components/MapaSala/MapaSala.tsx'
import { Modal } from '../../components/Modal/Modal.tsx'
import { Poster } from '../../components/Poster/Poster.tsx'
import { Restriccion } from '../../components/Restriccion/Restriccion.tsx'
import { useAuth } from '../../context/authContext.ts'
import { useCarrito } from '../../context/carritoContext.ts'
import { useCatalogo } from '../../context/catalogoContext.ts'
import { ApiError, api } from '../../services/api.ts'
import type { CategoriaConfiteria, MapaAsientosResponse, ReservaDTO, VentaConfiteriaDTO } from '../../services/api.ts'
import {
  CARGO_SERVICIO,
  MAX_ASIENTOS,
  MINUTOS_RETENCION,
  NOMBRE_TIPO,
  TIPOS_ENTRADA,
  descargarIcs,
  generarCodigoCompra,
  guardarCompra,
  precioTipo,
  redondear,
  soles,
} from '../../utils/compra.ts'
import type { CompraGuardada, MetodoPago, TipoEntrada } from '../../utils/compra.ts'
import styles from './ReservaFuncion.module.scss'

type Paso = 'butacas' | 'entradas' | 'dulceria' | 'pago' | 'listo'

const PASOS: Array<{ id: Paso; nombre: string }> = [
  { id: 'butacas', nombre: 'Butacas' },
  { id: 'entradas', nombre: 'Entradas' },
  { id: 'dulceria', nombre: 'Dulcería' },
  { id: 'pago', nombre: 'Pago' },
]

const TIPOS_VACIOS: Record<TipoEntrada, number> = { general: 0, nino: 0, mayor: 0, conadis: 0 }

const ORDEN_CATEGORIAS: CategoriaConfiteria[] = ['combos', 'canchita', 'bebidas', 'snacks']
const NOMBRE_CATEGORIA: Record<CategoriaConfiteria, string> = {
  combos: 'Combos',
  canchita: 'Canchita',
  bebidas: 'Bebidas',
  snacks: 'Snacks',
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

function fechaLarga(iso: string) {
  const d = new Date(`${iso}T00:00`)
  const texto = d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Reparte las butacas entre los tipos: quita de los descuentos si sobran y completa con General. */
function ajustarTipos(tipos: Record<TipoEntrada, number>, total: number): Record<TipoEntrada, number> {
  const t = { ...tipos }
  let otros = t.nino + t.mayor + t.conadis
  for (const k of ['conadis', 'mayor', 'nino'] as const) {
    while (otros > total && t[k] > 0) {
      t[k]--
      otros--
    }
  }
  t.general = total - otros
  return t
}

interface ResultadoCompra {
  compra: CompraGuardada
  boletos: ReservaDTO[]
  venta: VentaConfiteriaDTO | null
  aviso: string | null
}

export default function ReservaFuncion() {
  const { id } = useParams()
  const navigate = useNavigate()
  const funcionIdNum = Number(id)
  const funcionIdStr = String(id ?? '')

  const { peliculas, sedes, funciones, productos } = useCatalogo()
  const { usuario, abrirAcceso } = useAuth()
  const carrito = useCarrito()

  const funcion = funciones.find((f) => f.id === funcionIdNum)
  const pelicula = funcion ? peliculas.find((p) => p.id === funcion.peliculaId) : undefined
  const sede = funcion ? sedes.find((s) => s.id === funcion.sedeId) : undefined

  const [paso, setPaso] = useState<Paso>('butacas')
  const [mapa, setMapa] = useState<MapaAsientosResponse | null>(null)
  const [cargando, setCargando] = useState(true)
  const [seleccionados, setSeleccionados] = useState<string[]>([])
  const [tipos, setTipos] = useState<Record<TipoEntrada, number>>(TIPOS_VACIOS)
  const [error, setError] = useState<string | null>(null)
  const [mostrarSueltos, setMostrarSueltos] = useState(false)
  const [procesando, setProcesando] = useState(false)
  const [resultado, setResultado] = useState<ResultadoCompra | null>(null)

  // Temporizador de retención de butacas
  const [expira, setExpira] = useState<number | null>(null)
  const [ahora, setAhora] = useState(() => Date.now())
  const [agotado, setAgotado] = useState(false)

  const cargarMapa = useCallback(async () => {
    if (!funcionIdStr) return
    try {
      setMapa(await api.obtenerAsientos(funcionIdStr))
    } catch {
      setError('No se pudo cargar la disponibilidad de la sala. ¿Está encendido el servidor?')
    } finally {
      setCargando(false)
    }
  }, [funcionIdStr])

  useEffect(() => {
    void cargarMapa()
  }, [cargarMapa])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [paso])

  useEffect(() => {
    if (expira === null) return
    const t = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [expira])

  const restanteMs = expira === null ? null : Math.max(0, expira - ahora)

  useEffect(() => {
    if (restanteMs !== 0 || procesando || paso === 'listo') return
    setAgotado(true)
    setExpira(null)
    setSeleccionados([])
    setTipos(TIPOS_VACIOS)
    setPaso('butacas')
    void cargarMapa()
  }, [restanteMs, procesando, paso, cargarMapa])

  const sueltos = useMemo(() => (mapa ? asientosSueltos(mapa, seleccionados) : []), [mapa, seleccionados])

  const precioBase = funcion?.precio ?? 21
  const cantidad = seleccionados.length
  const lineasEntradas = TIPOS_ENTRADA.filter((t) => tipos[t.id] > 0).map((t) => ({
    ...t,
    cantidad: tipos[t.id],
    unitario: precioTipo(precioBase, t.id),
    subtotal: redondear(tipos[t.id] * precioTipo(precioBase, t.id)),
  }))
  const totalEntradas = redondear(lineasEntradas.reduce((a, l) => a + l.subtotal, 0))
  const cargo = redondear(cantidad * CARGO_SERVICIO)
  const totalFinal = redondear(totalEntradas + cargo + carrito.totalPrecio)

  const alternarAsiento = (codigo: string) => {
    if (!mapa || mapa.ocupados.includes(codigo)) return
    setError(null)
    setMostrarSueltos(false)
    const yaEsta = seleccionados.includes(codigo)
    if (!yaEsta && cantidad >= MAX_ASIENTOS) {
      setError(`Puedes elegir hasta ${MAX_ASIENTOS} butacas por compra.`)
      return
    }
    if (!yaEsta && esAccesible(mapa, codigo)) {
      toast.info(`${codigo} es un espacio para silla de ruedas`, {
        description: 'Resérvalo solo si lo necesitas tú o tu acompañante.',
      })
    }
    const nuevos = yaEsta ? seleccionados.filter((c) => c !== codigo) : [...seleccionados, codigo]
    setSeleccionados(nuevos)
    setTipos((t) => ajustarTipos(t, nuevos.length))
    if (nuevos.length > 0 && expira === null) setExpira(Date.now() + MINUTOS_RETENCION * 60_000)
    if (nuevos.length === 0) setExpira(null)
  }

  const cambiarTipo = (tipo: TipoEntrada, delta: number) => {
    if (tipo === 'general') return
    setTipos((t) => {
      const siguiente = Math.max(0, t[tipo] + delta)
      const otros = t.nino + t.mayor + t.conadis - t[tipo] + siguiente
      if (otros > cantidad) return t
      return ajustarTipos({ ...t, [tipo]: siguiente }, cantidad)
    })
  }

  const continuar = () => {
    setError(null)
    if (paso === 'butacas') {
      if (cantidad === 0) return setError('Elige al menos una butaca en el mapa.')
      if (sueltos.length > 0) {
        setMostrarSueltos(true)
        return setError(
          `No dejes butacas sueltas (${sueltos.join(', ')}). Mueve tu selección para que no quede un asiento vacío entre otros.`,
        )
      }
      setPaso('entradas')
    } else if (paso === 'entradas') {
      setPaso('dulceria')
    } else if (paso === 'dulceria') {
      setPaso('pago')
    }
  }

  const volver = () => {
    setError(null)
    const i = PASOS.findIndex((p) => p.id === paso)
    if (i > 0) setPaso(PASOS[i - 1].id)
  }

  const pagar = async (metodo: MetodoPago, referencia: string) => {
    if (!usuario || !funcion) return
    setProcesando(true)
    setError(null)
    await esperar(1600) // simula la pasarela

    const tiposPorAsiento: TipoEntrada[] = TIPOS_ENTRADA.flatMap((t) => Array<TipoEntrada>(tipos[t.id]).fill(t.id))
    const ordenados = [...seleccionados].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
    const boletos: ReservaDTO[] = []
    let venta: VentaConfiteriaDTO | null = null
    let aviso: string | null = null

    try {
      for (const asiento of ordenados) {
        boletos.push(
          await api.crearReserva({ funcion_id: funcionIdStr, asiento, nombre_cliente: usuario.nombre }),
        )
      }
      if (carrito.items.length > 0) {
        venta = await api.registrarVentaConfiteria({
          sedeId: sede?.id ?? null,
          nombreCliente: usuario.nombre,
          items: carrito.items.map((i) => ({ productoId: i.producto.id, cantidad: i.cantidad })),
        })
        carrito.vaciar()
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'No se pudo completar la compra.'
      if (boletos.length === 0) {
        await cargarMapa()
        setProcesando(false)
        if (err instanceof ApiError && err.status === 409) {
          setSeleccionados([])
          setTipos(TIPOS_VACIOS)
          setPaso('butacas')
          setError(`Alguien acaba de tomar una de tus butacas (${msg}). Elige otras, el mapa ya está actualizado.`)
        } else {
          setError(msg)
        }
        toast.error('No se realizó ningún cobro', { description: msg })
        return
      }
      aviso = `Solo se pudieron emitir ${boletos.length} de ${ordenados.length} entradas: ${msg}. Solo se te cobrará lo emitido.`
    }

    const compra: CompraGuardada = {
      codigo: generarCodigoCompra(),
      funcionId: funcion.id,
      reservas: boletos.map((b, i) => ({ id: b.id, asiento: b.asiento, tipo: tiposPorAsiento[i] ?? 'general' })),
      metodo,
      referenciaPago: referencia,
      total: redondear(
        boletos.reduce((a, _b, i) => a + precioTipo(precioBase, tiposPorAsiento[i] ?? 'general'), 0) +
          boletos.length * CARGO_SERVICIO +
          (venta?.total ?? 0),
      ),
      creadoEn: new Date().toISOString(),
    }
    guardarCompra(compra)
    setResultado({ compra, boletos, venta, aviso })
    setExpira(null)
    setProcesando(false)
    setPaso('listo')
    toast.success('¡Compra confirmada!', { description: `Código ${compra.codigo}` })
  }

  // ---------- Pantallas ----------

  if (!funcion || !pelicula) {
    return (
      <section className={styles.pagina}>
        <div className={styles.vacio}>
          <h1>Función no encontrada</h1>
          <p className={styles.sub}>La función solicitada no existe o ya no está disponible.</p>
          <Link to="/peliculas" className={styles.btnSecundario}>
            Ver cartelera
          </Link>
        </div>
      </section>
    )
  }

  const nombreSede = sede?.nombre ?? 'Lumiere'

  if (paso === 'listo' && resultado) {
    const { compra, boletos, venta, aviso } = resultado
    return (
      <section className={styles.pagina}>
        <div className={styles.exito}>
          <div className={styles.check} aria-hidden="true">
            <svg viewBox="0 0 52 52">
              <circle cx="26" cy="26" r="24" />
              <path d="M15 27l7 7 15-16" />
            </svg>
          </div>
          <p className={styles.etiquetaOk}>Compra confirmada</p>
          <h1>¡Nos vemos en el cine, {usuario?.nombre.split(' ')[0]}!</h1>
          <p className={styles.sub}>
            Tus entradas quedan guardadas en <Link to="/mis-reservas">Mis Reservas</Link> de tu cuenta{' '}
            <strong>{usuario?.correo}</strong>.
          </p>
          <div className={styles.codigoCompra}>
            <span>Código de compra</span>
            <strong>{compra.codigo}</strong>
          </div>
        </div>

        {aviso && <p className={styles.error}>{aviso}</p>}

        <div className={styles.boletos}>
          {boletos.map((b, i) => (
            <BoletoDigital
              key={b.id}
              datos={{
                reservaId: b.id,
                funcionId: funcion.id,
                asiento: b.asiento,
                pelicula: pelicula.titulo,
                clasificacion: pelicula.clasificacion,
                sede: nombreSede,
                sala: funcion.sala,
                fecha: funcion.fecha,
                hora: funcion.hora,
                formato: funcion.formato,
                idioma: funcion.idioma,
                tipo: NOMBRE_TIPO[compra.reservas[i]?.tipo ?? 'general'],
                precio: precioTipo(precioBase, compra.reservas[i]?.tipo ?? 'general'),
                titular: b.nombre_cliente,
                codigoCompra: compra.codigo,
              }}
            />
          ))}
        </div>

        <div className={styles.resumenFinal}>
          {venta && (
            <div className={styles.bloqueFinal}>
              <h3>Retira en Dulcería</h3>
              <ul>
                {venta.items.map((it) => (
                  <li key={it.productoId}>
                    <span>
                      {it.cantidad} × {it.nombre}
                    </span>
                    <strong>{soles(it.subtotal)}</strong>
                  </li>
                ))}
              </ul>
              <p className={styles.mini}>Muestra el código {compra.codigo} en la caja rápida de dulcería.</p>
            </div>
          )}
          <div className={styles.bloqueFinal}>
            <h3>Pago</h3>
            <ul>
              <li>
                <span>Medio</span>
                <strong>{compra.referenciaPago}</strong>
              </li>
              <li>
                <span>Fecha</span>
                <strong>{new Date(compra.creadoEn).toLocaleString('es-PE')}</strong>
              </li>
              <li className={styles.totalLinea}>
                <span>Total pagado</span>
                <strong>{soles(compra.total)}</strong>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.accionesOk} data-no-print>
          <button type="button" className={styles.btnPrimario} onClick={() => window.print()}>
            Descargar / imprimir entradas
          </button>
          <button
            type="button"
            className={styles.btnSecundario}
            onClick={() =>
              descargarIcs({
                titulo: `${pelicula.titulo} — Lumiere`,
                fecha: funcion.fecha,
                hora: funcion.hora,
                duracionMin: pelicula.duracionMin,
                lugar: `${nombreSede}${sede ? `, ${sede.direccion}` : ''}`,
                descripcion: `${funcion.sala} · Butacas ${boletos.map((b) => b.asiento).join(', ')} · Código ${compra.codigo}`,
              })
            }
          >
            Agregar al calendario
          </button>
          <Link to="/mis-reservas" className={styles.btnSecundario}>
            Ir a Mis Reservas
          </Link>
          <button type="button" className={styles.btnTexto} onClick={() => navigate('/')}>
            Volver al inicio
          </button>
        </div>

        <ul className={styles.recordatorios} data-no-print>
          <li>Llega 15 minutos antes; la sala abre 20 minutos antes de la función.</li>
          <li>Presenta el QR desde tu celular, no hace falta imprimir.</li>
          <li>Las entradas con descuento requieren documento que lo acredite.</li>
        </ul>
      </section>
    )
  }

  const indicePaso = PASOS.findIndex((p) => p.id === paso)
  const minutos = restanteMs === null ? 0 : Math.floor(restanteMs / 60_000)
  const segundos = restanteMs === null ? 0 : Math.floor((restanteMs % 60_000) / 1000)
  const urgente = restanteMs !== null && restanteMs < 60_000

  const productosVisibles = productos.filter((p) => p.disponible)

  const butacasOrdenadas = [...seleccionados].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))

  return (
    <section className={styles.compra}>
      <div className={styles.barraPasos}>
        <div className={styles.barraInterior}>
          <ol className={styles.pasos} aria-label="Pasos de la compra">
            {PASOS.map((p, i) => (
              <li
                key={p.id}
                className={i < indicePaso ? styles.pasoHecho : i === indicePaso ? styles.pasoActual : styles.paso}
                aria-current={i === indicePaso ? 'step' : undefined}
              >
                <span className={styles.pasoNum}>{i + 1}</span>
                <span className={styles.pasoNombre}>{p.nombre}</span>
              </li>
            ))}
          </ol>
          {restanteMs !== null && (
            <p className={urgente ? styles.relojUrgente : styles.reloj} role="timer">
              Tiempo restante{' '}
              <strong>
                {String(minutos).padStart(2, '0')}:{String(segundos).padStart(2, '0')}
              </strong>
            </p>
          )}
        </div>
      </div>

      <div className={styles.layout}>
        <aside className={styles.resumen}>
          <div className={styles.resumenPelicula}>
            <Poster pelicula={pelicula} className={styles.resumenPoster} />
            <div>
              <h1>{pelicula.titulo}</h1>
              <p>
                {funcion.formato} · {funcion.idioma} · <Restriccion clasificacion={pelicula.clasificacion} />
              </p>
            </div>
          </div>

          <dl className={styles.datosFuncion}>
            <div>
              <dt>Cine</dt>
              <dd>{nombreSede}</dd>
            </div>
            <div>
              <dt>Fecha</dt>
              <dd>{fechaLarga(funcion.fecha)}</dd>
            </div>
            <div>
              <dt>Hora</dt>
              <dd>{funcion.hora}</dd>
            </div>
            <div>
              <dt>Sala</dt>
              <dd>{funcion.sala}</dd>
            </div>
            <div>
              <dt>Butacas</dt>
              <dd>{cantidad > 0 ? butacasOrdenadas.join(', ') : '—'}</dd>
            </div>
          </dl>

          {(lineasEntradas.length > 0 || carrito.items.length > 0) && (
            <ul className={styles.lineas}>
              {lineasEntradas.map((l) => (
                <li key={l.id}>
                  <span>
                    {l.cantidad} × Entrada {l.nombre}
                  </span>
                  <span>{soles(l.subtotal)}</span>
                </li>
              ))}
              {carrito.items.map((i) => (
                <li key={i.producto.id}>
                  <span>
                    {i.cantidad} × {i.producto.nombre}
                  </span>
                  <span>{soles(redondear(i.cantidad * i.producto.precio))}</span>
                </li>
              ))}
              {cantidad > 0 && (
                <li className={styles.cargo}>
                  <span>Cargo por servicio</span>
                  <span>{soles(cargo)}</span>
                </li>
              )}
            </ul>
          )}

          <div className={styles.totalResumen}>
            <span>Total</span>
            <strong>{soles(totalFinal)}</strong>
          </div>
        </aside>

        <div className={styles.panel}>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          {paso === 'butacas' && (
            <>
              <h2 className={styles.tituloPaso}>Selecciona tus butacas</h2>
              <p className={styles.sub}>Puedes elegir hasta {MAX_ASIENTOS} butacas.</p>
              {cargando || !mapa ? (
                <div className={styles.esqueletoMapa} aria-label="Cargando mapa de butacas">
                  {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} />
                  ))}
                </div>
              ) : (
                <MapaSala
                  mapa={mapa}
                  seleccionados={seleccionados}
                  sueltos={mostrarSueltos ? sueltos : []}
                  onAlternar={alternarAsiento}
                />
              )}
            </>
          )}

          {paso === 'entradas' && (
            <>
              <h2 className={styles.tituloPaso}>Selecciona tus entradas</h2>
              <p className={styles.sub}>
                Tienes {cantidad} {cantidad === 1 ? 'butaca' : 'butacas'}. Las que no asignes a otro tipo se cobran como
                General.
              </p>
              <table className={styles.tablaTipos}>
                <thead>
                  <tr>
                    <th>Tipo de entrada</th>
                    <th>Precio</th>
                    <th>Cantidad</th>
                  </tr>
                </thead>
                <tbody>
                  {TIPOS_ENTRADA.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <strong>{t.nombre}</strong>
                        <small>{t.detalle}</small>
                      </td>
                      <td className={styles.precioCelda}>{soles(precioTipo(precioBase, t.id))}</td>
                      <td>
                        {t.id === 'general' ? (
                          <span className={styles.cantidadFija}>{tipos.general}</span>
                        ) : (
                          <div className={styles.contador}>
                            <button
                              type="button"
                              onClick={() => cambiarTipo(t.id, -1)}
                              disabled={tipos[t.id] === 0}
                              aria-label={`Quitar entrada ${t.nombre}`}
                            >
                              −
                            </button>
                            <span>{tipos[t.id]}</span>
                            <button
                              type="button"
                              onClick={() => cambiarTipo(t.id, 1)}
                              disabled={tipos.general === 0}
                              aria-label={`Agregar entrada ${t.nombre}`}
                            >
                              +
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className={styles.nota}>
                Las entradas con descuento se validan en la puerta de la sala con DNI o carné.
              </p>
            </>
          )}

          {paso === 'dulceria' && (
            <>
              <h2 className={styles.tituloPaso}>Dulcería</h2>
              <p className={styles.sub}>Agrega productos y recógelos en la caja rápida. Este paso es opcional.</p>
              {productosVisibles.length === 0 ? (
                <p className={styles.aviso}>La dulcería no está disponible en este momento.</p>
              ) : (
                ORDEN_CATEGORIAS.map((cat) => {
                  const lista = productosVisibles.filter((p) => p.categoria === cat)
                  if (lista.length === 0) return null
                  return (
                    <div key={cat} className={styles.categoria}>
                      <h3>{NOMBRE_CATEGORIA[cat]}</h3>
                      <ul className={styles.productos}>
                        {lista.map((p) => {
                          const n = carrito.cantidadDe(p.id)
                          return (
                            <li key={p.id} className={styles.producto}>
                              <div className={styles.productoImg}>
                                {p.imagen ? <img src={p.imagen} alt="" /> : <IconoCategoria categoria={p.categoria} size={40} />}
                              </div>
                              <div className={styles.productoInfo}>
                                <strong>{p.nombre}</strong>
                                <small>{p.descripcion}</small>
                              </div>
                              <span className={styles.precioCelda}>{soles(p.precio)}</span>
                              <div className={styles.contador}>
                                <button
                                  type="button"
                                  onClick={() => carrito.quitar(p.id)}
                                  disabled={n === 0}
                                  aria-label={`Quitar ${p.nombre}`}
                                >
                                  −
                                </button>
                                <span>{n}</span>
                                <button type="button" onClick={() => carrito.agregar(p)} aria-label={`Agregar ${p.nombre}`}>
                                  +
                                </button>
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )
                })
              )}
            </>
          )}

          {paso === 'pago' && (
            <>
              <h2 className={styles.tituloPaso}>Pago</h2>
              {!usuario ? (
                <div className={styles.requiereCuenta}>
                  <strong>Inicia sesión para pagar</strong>
                  <p>Tus entradas se guardan en tu cuenta Lumiere. Tus butacas siguen reservadas mientras corra el tiempo.</p>
                  <button
                    type="button"
                    className={styles.btnPrimario}
                    onClick={() => abrirAcceso('Inicia sesión o crea tu cuenta para pagar tus entradas.')}
                  >
                    Iniciar sesión
                  </button>
                </div>
              ) : (
                <FormPago
                  total={totalFinal}
                  procesando={procesando}
                  titularSugerido={usuario.nombre}
                  onPagar={(m, r) => void pagar(m, r)}
                />
              )}
            </>
          )}
        </div>
      </div>

      <div className={styles.barraInferior}>
        <div className={styles.barraInterior}>
          <div className={styles.totalBarra}>
            <span>Total</span>
            <strong>{soles(totalFinal)}</strong>
          </div>
          <div className={styles.botonesBarra}>
            {indicePaso > 0 ? (
              <button type="button" className={styles.btnSecundario} onClick={volver} disabled={procesando}>
                Atrás
              </button>
            ) : (
              <Link to={`/pelicula/${pelicula.id}`} className={styles.btnSecundario}>
                Atrás
              </Link>
            )}
            {paso !== 'pago' && (
              <button type="button" className={styles.btnPrimario} onClick={continuar} disabled={cantidad === 0}>
                {paso === 'dulceria' && carrito.items.length === 0 ? 'Omitir' : 'Continuar'}
              </button>
            )}
          </div>
        </div>
      </div>

      <Modal abierto={agotado} alCerrar={() => setAgotado(false)} titulo="Se acabó el tiempo" cerrable={false}>
        <p className={styles.sub}>
          Liberamos tus butacas para que otras personas puedan comprarlas. Puedes volver a elegirlas si siguen libres.
        </p>
        <div className={styles.accionesModal}>
          <button type="button" className={styles.btnPrimario} onClick={() => setAgotado(false)}>
            Elegir butacas de nuevo
          </button>
        </div>
      </Modal>
    </section>
  )
}
