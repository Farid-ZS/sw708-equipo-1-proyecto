import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { BoletoDigital } from '../../components/BoletoDigital/BoletoDigital.tsx'
import { Modal, ModalConfirmar } from '../../components/Modal/Modal.tsx'
import { useAuth } from '../../context/authContext.ts'
import { useCatalogo } from '../../context/catalogoContext.ts'
import { ApiError, api } from '../../services/api.ts'
import type { ReservaDTO, VentaConfiteriaDTO } from '../../services/api.ts'
import { NOMBRE_TIPO, buscarCompraDeReserva } from '../../utils/compra.ts'
import styles from './MisReservas.module.scss'

const HORAS_LIMITE_CANCELACION = 2

export default function MisReservas() {
  const { usuario, abrirAcceso } = useAuth()
  const { funciones, peliculas, sedes } = useCatalogo()

  const [tab, setTab] = useState<'boletos' | 'dulceria'>('boletos')
  const [verTodasAdmin, setVerTodasAdmin] = useState(false)
  const [filtro, setFiltro] = useState('')
  const [reservas, setReservas] = useState<ReservaDTO[]>([])
  const [ventasDulceria, setVentasDulceria] = useState<VentaConfiteriaDTO[]>([])
  const [cargando, setCargando] = useState(false)
  const [cancelandoId, setCancelandoId] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [verEntrada, setVerEntrada] = useState<ReservaDTO | null>(null)
  const [porCancelar, setPorCancelar] = useState<ReservaDTO | null>(null)

  const cargar = useCallback(async () => {
    if (!usuario) return
    setCargando(true)
    setError(null)
    try {
      const [r, v] = await Promise.all([api.listarReservas(), api.listarVentasConfiteria()])
      setReservas(r)
      setVentasDulceria(v)
    } catch {
      setError('No se pudieron consultar tus reservas desde el servidor.')
    } finally {
      setCargando(false)
    }
  }, [usuario])

  useEffect(() => {
    if (usuario) void cargar()
  }, [usuario, cargar])

  if (!usuario) {
    return (
      <section className={styles.pagina}>
        <div className={styles.bloqueado}>
          <p className={styles.eyebrow}>Acceso exclusivo para clientes</p>
          <h1>Inicia sesión para ver tus reservas</h1>
          <p className={styles.sub}>
            Tus entradas digitales, códigos de dulcería y cancelaciones se guardan de forma segura en tu cuenta Lumiere.
          </p>
          <button
            type="button"
            className={styles.btn}
            onClick={() => abrirAcceso('Inicia sesión para consultar tus entradas y pedidos.')}
          >
            Iniciar sesión o crear cuenta
          </button>
        </div>
      </section>
    )
  }

  const cancelarBoleto = async (reserva: ReservaDTO) => {
    setCancelandoId(reserva.id)
    setMensaje(null)
    setError(null)
    try {
      await api.cancelarReserva(reserva.id, `Cancelado por ${usuario.nombre}`)
      toast.success(`Entrada ${reserva.asiento} cancelada`, {
        description: 'La butaca quedó libre. El reembolso llega a tu medio de pago en 5 a 7 días hábiles.',
      })
      await cargar()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'No se pudo cancelar el boleto.'
      setError(msg)
      toast.error(msg)
    } finally {
      setCancelandoId(null)
      setPorCancelar(null)
    }
  }

  const esAdmin = usuario.rol === 'admin'
  const nombreCuenta = usuario.nombre.trim().toLowerCase()
  const q = filtro.trim().toLowerCase()

  const propiasBoletos =
    esAdmin && verTodasAdmin
      ? reservas
      : reservas.filter((r) => r.nombre_cliente.trim().toLowerCase() === nombreCuenta)

  const propiasDulceria =
    esAdmin && verTodasAdmin
      ? ventasDulceria
      : ventasDulceria.filter((v) => v.nombreCliente.trim().toLowerCase() === nombreCuenta)

  const reservasVisibles = propiasBoletos.filter(
    (r) =>
      !q ||
      r.nombre_cliente.toLowerCase().includes(q) ||
      r.asiento.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q)
  )
  const ventasVisibles = propiasDulceria.filter(
    (v) => !q || v.nombreCliente.toLowerCase().includes(q) || v.id.toLowerCase().includes(q)
  )

  return (
    <section className={styles.pagina}>
      <header className={styles.cabecera}>
        <div>
          <p className={styles.eyebrow}>Cuenta de {usuario.nombre}</p>
          <h1>Mis Reservas</h1>
          <p className={styles.sub}>Tus entradas digitales y pedidos de dulcería registrados en tu cuenta.</p>
        </div>

        <input
          type="search"
          className={styles.buscar}
          placeholder="Buscar por butaca o código…"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          aria-label="Filtrar reservas"
        />
      </header>

      <div className={styles.tabs}>
        <button
          type="button"
          className={tab === 'boletos' ? styles.tabActiva : styles.tab}
          onClick={() => setTab('boletos')}
        >
          Entradas ({reservasVisibles.length})
        </button>
        <button
          type="button"
          className={tab === 'dulceria' ? styles.tabActiva : styles.tab}
          onClick={() => setTab('dulceria')}
        >
          Pedidos de Dulcería ({ventasVisibles.length})
        </button>
        {esAdmin && (
          <label className={styles.toggleAdmin}>
            <input
              type="checkbox"
              checked={verTodasAdmin}
              onChange={(e) => setVerTodasAdmin(e.target.checked)}
            />
            Ver todas las cuentas (Admin)
          </label>
        )}
      </div>

      {mensaje && <p className={styles.ok}>{mensaje}</p>}
      {error && <p className={styles.err}>{error}</p>}

      {cargando ? (
        <div className={styles.lista} aria-label="Cargando tu historial">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`esqueleto ${styles.esqueleto}`} />
          ))}
        </div>
      ) : tab === 'boletos' ? (
        reservasVisibles.length === 0 ? (
          <div className={styles.vacioBox}>
            <p>Todavía no tienes entradas reservadas en esta cuenta.</p>
            <Link to="/peliculas" className={styles.btn}>
              Explorar cartelera
            </Link>
          </div>
        ) : (
          <div className={styles.lista}>
            {reservasVisibles.map((r) => {
              const fn = funciones.find((f) => String(f.id) === r.funcion_id)
              const peli = fn ? peliculas.find((p) => p.id === fn.peliculaId) : undefined
              const cine = fn ? sedes.find((s) => s.id === fn.sedeId) : undefined
              const extra = buscarCompraDeReserva(r.id)
              const inicio = fn ? new Date(`${fn.fecha}T${fn.hora}`) : null
              const pasada = inicio ? inicio < new Date() : false
              const cancelable = inicio ? inicio.getTime() - Date.now() > HORAS_LIMITE_CANCELACION * 3_600_000 : true

              return (
                <article key={r.id} className={styles.ticket}>
                  <div className={styles.asientoBox}>
                    <span>Butaca</span>
                    <strong>{r.asiento}</strong>
                  </div>
                  <div className={styles.info}>
                    <h3>{peli ? peli.titulo : `Función #${r.funcion_id}`}</h3>
                    <p className={styles.meta}>
                      {cine ? `${cine.nombre} · ` : ''}
                      {fn ? `${fn.sala} · ${fn.fecha} ${fn.hora} · ${fn.formato} · ${fn.idioma}` : `ID función: ${r.funcion_id}`}
                    </p>
                    <p className={styles.titular}>
                      Titular: <strong>{r.nombre_cliente}</strong> · Reservado el{' '}
                      {new Date(r.reservado_en).toLocaleString('es-PE')}
                    </p>
                    <p className={styles.codigo}>
                      {extra ? `Compra ${extra.compra.codigo} · ${NOMBRE_TIPO[extra.reserva.tipo]}` : `Código: ${r.id}`}
                    </p>
                  </div>
                  <div className={styles.acciones}>
                    {pasada ? (
                      <span className={styles.estadoPasada}>Función vista</span>
                    ) : (
                      <>
                        <button type="button" className={styles.btnEntrada} onClick={() => setVerEntrada(r)}>
                          Ver entrada (QR)
                        </button>
                        <button
                          type="button"
                          className={styles.btnCancelar}
                          disabled={cancelandoId === r.id || !cancelable}
                          title={cancelable ? undefined : `Solo se puede cancelar hasta ${HORAS_LIMITE_CANCELACION} h antes`}
                          onClick={() => setPorCancelar(r)}
                        >
                          {cancelandoId === r.id ? 'Liberando…' : 'Cancelar'}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )
      ) : ventasVisibles.length === 0 ? (
        <div className={styles.vacioBox}>
          <p>Aún no has hecho pedidos de dulcería con esta cuenta.</p>
          <Link to="/dulceria" className={styles.btn}>
            Ir a Dulcería
          </Link>
        </div>
      ) : (
        <div className={styles.lista}>
          {ventasVisibles.map((v) => {
            const cine = v.sedeId ? sedes.find((s) => s.id === v.sedeId) : undefined
            return (
              <article key={v.id} className={styles.ticket}>
                <div className={styles.asientoBox}>
                  <span>Total</span>
                  <strong>S/ {v.total.toFixed(2)}</strong>
                </div>
                <div className={styles.info}>
                  <h3>Pedido de Dulcería — {v.nombreCliente}</h3>
                  <p className={styles.meta}>
                    {cine ? `${cine.nombre} · ` : ''}
                    {new Date(v.creadoEn).toLocaleString('es-PE')}
                  </p>
                  <ul className={styles.itemsDulceria}>
                    {v.items.map((it) => (
                      <li key={it.productoId}>
                        {it.cantidad} × {it.nombre} (S/ {it.subtotal.toFixed(2)})
                      </li>
                    ))}
                  </ul>
                  <p className={styles.codigo}>Orden: {v.id}</p>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {(() => {
        if (!verEntrada) return null
        const fn = funciones.find((f) => String(f.id) === verEntrada.funcion_id)
        const peli = fn ? peliculas.find((p) => p.id === fn.peliculaId) : undefined
        const cine = fn ? sedes.find((s) => s.id === fn.sedeId) : undefined
        const extra = buscarCompraDeReserva(verEntrada.id)
        return (
          <Modal abierto alCerrar={() => setVerEntrada(null)} titulo="Tu entrada" variante="ancho">
            <BoletoDigital
              datos={{
                reservaId: verEntrada.id,
                funcionId: verEntrada.funcion_id,
                asiento: verEntrada.asiento,
                pelicula: peli?.titulo ?? `Función #${verEntrada.funcion_id}`,
                clasificacion: peli?.clasificacion,
                sede: cine?.nombre ?? 'Lumiere',
                sala: fn?.sala ?? '—',
                fecha: fn?.fecha ?? '',
                hora: fn?.hora ?? '',
                formato: fn?.formato ?? '',
                idioma: fn?.idioma ?? '',
                tipo: extra ? NOMBRE_TIPO[extra.reserva.tipo] : undefined,
                titular: verEntrada.nombre_cliente,
                codigoCompra: extra?.compra.codigo,
              }}
            />
            <p className={styles.notaModal}>Sube el brillo de tu pantalla al mostrar el QR en la puerta de la sala.</p>
          </Modal>
        )
      })()}

      <ModalConfirmar
        abierto={porCancelar !== null}
        titulo="¿Cancelar esta entrada?"
        textoConfirmar="Sí, cancelar entrada"
        peligro
        cargando={cancelandoId !== null}
        onCancelar={() => setPorCancelar(null)}
        onConfirmar={() => porCancelar && void cancelarBoleto(porCancelar)}
      >
        <p>
          Vas a liberar la butaca <strong>{porCancelar?.asiento}</strong>. Otra persona podrá comprarla de inmediato.
        </p>
        <p>
          Política: se reembolsa el 100% del valor de la entrada si cancelas hasta {HORAS_LIMITE_CANCELACION} horas antes
          de la función. El cargo por servicio no es reembolsable.
        </p>
      </ModalConfirmar>
    </section>
  )
}
