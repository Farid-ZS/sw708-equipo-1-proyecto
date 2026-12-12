import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import logo from '../../assets/images/logo_lumiere.png'
import { useAuth } from '../../context/authContext.ts'
import { useCarrito } from '../../context/carritoContext.ts'
import { useSede } from '../../context/sedeContext.ts'
import { ApiError, api } from '../../services/api.ts'
import type { VentaConfiteriaDTO } from '../../services/api.ts'
import styles from './CarritoDrawer.module.scss'

interface Props {
  abierto: boolean
  alCerrar: () => void
}

export function CarritoDrawer({ abierto, alCerrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const { items, totalItems, totalPrecio, agregar, quitar, eliminar, vaciar } = useCarrito()
  const { sede, cambiarSede } = useSede()
  const { usuario, requerirUsuario } = useAuth()

  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recibo, setRecibo] = useState<VentaConfiteriaDTO | null>(null)

  useEffect(() => {
    const d = dialogo.current
    if (!d) return
    if (abierto && !d.open) d.showModal()
    if (!abierto && d.open) d.close()
  }, [abierto])

  useEffect(() => {
    if (!abierto) return
    const anchoBarra = window.innerWidth - document.documentElement.clientWidth
    const overflowOriginal = document.body.style.overflow
    const paddingOriginal = document.body.style.paddingRight
    document.body.style.overflow = 'hidden'
    if (anchoBarra > 0) document.body.style.paddingRight = `${anchoBarra}px`
    return () => {
      document.body.style.overflow = overflowOriginal
      document.body.style.paddingRight = paddingOriginal
    }
  }, [abierto])

  const ejecutarCompra = async (nombreTitular: string) => {
    if (items.length === 0) return
    setEnviando(true)
    setError(null)
    try {
      const venta = await api.registrarVentaConfiteria({
        sedeId: sede?.id ?? null,
        nombreCliente: nombreTitular,
        items: items.map((i) => ({ productoId: i.producto.id, cantidad: i.cantidad })),
      })
      setRecibo(venta)
      vaciar()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo registrar tu pedido.')
    } finally {
      setEnviando(false)
    }
  }

  const finalizar = () => {
    setError(null)
    if (!usuario) {
      alCerrar()
      requerirUsuario(
        () => {},
        'Inicia sesión o crea tu cuenta Lumiere para finalizar tu pedido de dulcería.'
      )
      return
    }
    void ejecutarCompra(usuario.nombre)
  }

  return (
    <dialog
      ref={dialogo}
      className={styles.dialogo}
      aria-labelledby="carrito-titulo"
      onClose={() => {
        setError(null)
        alCerrar()
      }}
    >
      <div className={styles.cabecera}>
        <img src={logo} alt="Lumiere Cines" className={styles.logo} />
        <button type="button" className={styles.cerrar} onClick={alCerrar} aria-label="Cerrar pedido">
          ×
        </button>
      </div>

      <div className={styles.tituloRow}>
        <h2 id="carrito-titulo">Tu pedido</h2>
        {totalItems > 0 && <span className={styles.pill}>{totalItems}</span>}
      </div>

      <div className={styles.recojo}>
        <div>
          <span>Cine de recojo</span>
          <strong>{sede ? sede.nombre : 'Elige un cine'}</strong>
        </div>
        <button
          type="button"
          onClick={() => {
            alCerrar()
            cambiarSede()
          }}
        >
          {sede ? 'Cambiar' : 'Elegir'}
        </button>
      </div>

      {recibo && (
        <div className={styles.recibo}>
          <p className={styles.reciboOk}>¡Pedido confirmado!</p>
          <p>
            Titular: <strong>{recibo.nombreCliente}</strong> · Total <strong>S/ {recibo.total.toFixed(2)}</strong>
          </p>
          <p className={styles.codigo}>Orden: {recibo.id}</p>
          <Link to="/mis-reservas" className={styles.verReservas} onClick={alCerrar}>
            Ver en Mis Reservas →
          </Link>
        </div>
      )}

      {error && <p className={styles.error}>{error}</p>}

      {items.length === 0 ? (
        <div className={styles.vacio}>
          <svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 18h24l-3 22H15l-3-22Z" />
            <circle cx="19" cy="13" r="3.5" />
            <circle cx="24" cy="11" r="4" />
            <circle cx="29" cy="13" r="3.5" />
          </svg>
          <strong>Tu bolsa está vacía</strong>
          <p>Agrega combos, canchita o bebidas desde Dulcería para armar tu pedido.</p>
          <Link to="/dulceria" className={styles.irDulceria} onClick={alCerrar}>
            Ir a Dulcería
          </Link>
        </div>
      ) : (
        <>
          <div className={styles.listaHeader}>
            <span>Productos ({totalItems})</span>
            <button type="button" className={styles.vaciar} onClick={vaciar}>
              Vaciar bolsa
            </button>
          </div>

          <ul className={styles.lista}>
            {items.map(({ producto, cantidad }) => (
              <li key={producto.id} className={styles.item}>
                <div className={styles.itemTop}>
                  <div>
                    <strong>{producto.nombre}</strong>
                    <span>S/ {producto.precio.toFixed(2)} c/u</span>
                  </div>
                  <button
                    type="button"
                    className={styles.quitar}
                    onClick={() => eliminar(producto.id)}
                    aria-label={`Quitar ${producto.nombre}`}
                  >
                    ×
                  </button>
                </div>
                <div className={styles.itemBottom}>
                  <div className={styles.contador}>
                    <button type="button" onClick={() => quitar(producto.id)} aria-label="Menos uno">
                      −
                    </button>
                    <span>{cantidad}</span>
                    <button type="button" onClick={() => agregar(producto)} aria-label="Más uno">
                      +
                    </button>
                  </div>
                  <strong className={styles.subtotal}>S/ {(producto.precio * cantidad).toFixed(2)}</strong>
                </div>
              </li>
            ))}
          </ul>

          <div className={styles.pie}>
            <div className={styles.desglose}>
              <div>
                <span>Subtotal</span>
                <span>S/ {totalPrecio.toFixed(2)}</span>
              </div>
              <div>
                <span>Recojo exprés</span>
                <span className={styles.gratis}>Gratis</span>
              </div>
              <div className={styles.total}>
                <span>Total</span>
                <strong>S/ {totalPrecio.toFixed(2)}</strong>
              </div>
            </div>

            {usuario ? (
              <p className={styles.titular}>
                Titular: <strong>{usuario.nombre}</strong>
              </p>
            ) : (
              <p className={styles.avisoCuenta}>
                Necesitas iniciar sesión para confirmar tu pedido. Tu bolsa se mantendrá guardada.
              </p>
            )}

            <button type="button" className={styles.primario} disabled={enviando} onClick={finalizar}>
              {enviando
                ? 'Procesando pedido…'
                : usuario
                  ? `Confirmar pedido · S/ ${totalPrecio.toFixed(2)}`
                  : 'Iniciar sesión para pedir'}
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}

