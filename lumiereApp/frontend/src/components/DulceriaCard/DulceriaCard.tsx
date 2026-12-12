import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useCarrito } from '../../context/carritoContext.ts'
import type { CategoriaConfiteria, ProductoConfiteria } from '../../services/api.ts'
import { TextoExpandible } from '../TextoExpandible/TextoExpandible.tsx'
import styles from './DulceriaCard.module.scss'

export const ETIQUETA_CATEGORIA: Record<CategoriaConfiteria, string> = {
  combos: 'Combo',
  canchita: 'Canchita',
  bebidas: 'Bebida',
  snacks: 'Snack',
}

export function IconoCategoria({ categoria, size = 86 }: { categoria: CategoriaConfiteria; size?: number }) {
  if (categoria === 'combos') {
    return (
      <svg viewBox="0 0 80 80" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        {/* Canchita */}
        <path d="M12 32h28l-4 34H16L12 32Z" fill="currentColor" fillOpacity="0.1" />
        <path d="M15 32c0-5 3.5-8 7-8 1.4 0 2.7.5 3.8 1.3C27 22.8 29.4 21 32 21c3.8 0 6.8 3 6.8 6.8 0 1.6-.5 3-1.4 4.2" />
        <circle cx="20" cy="26" r="4.2" />
        <circle cx="27" cy="22" r="4.8" />
        <circle cx="34" cy="26" r="4" />
        <path d="M21 32v34M31 32v34" opacity="0.45" />
        {/* Bebida */}
        <path d="M47 30h19l-3 36H50l-3-36Z" fill="currentColor" fillOpacity="0.1" />
        <path d="M44 30h25" />
        <path d="M56.5 30l4-14h7" />
        <path d="M49 44h15" opacity="0.45" />
      </svg>
    )
  }
  if (categoria === 'canchita') {
    return (
      <svg viewBox="0 0 80 80" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 30h40l-6 38H26l-6-38Z" fill="currentColor" fillOpacity="0.1" />
        <circle cx="29" cy="23" r="6" />
        <circle cx="40" cy="19" r="7" />
        <circle cx="51" cy="23" r="6" />
        <circle cx="35" cy="27" r="4.5" />
        <circle cx="46" cy="27" r="4.5" />
        <path d="M31 30v38M40 30v38M49 30v38" opacity="0.45" />
      </svg>
    )
  }
  if (categoria === 'bebidas') {
    return (
      <svg viewBox="0 0 80 80" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M25 26h30l-4 42H29l-4-42Z" fill="currentColor" fillOpacity="0.1" />
        <path d="M21 26h38" />
        <path d="M25 21h30l-2 5H27l-2-5Z" />
        <path d="M40 21l5-12h10" />
        <path d="M29 44h22" opacity="0.45" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 48h52l-6 18H20l-6-18Z" fill="currentColor" fillOpacity="0.1" />
      <path d="M18 48l10-18 12 18" />
      <path d="M34 48l12-22 12 22" />
      <path d="M48 48l8-14 6 14" />
    </svg>
  )
}

export function DulceriaCard({ producto }: { producto: ProductoConfiteria }) {
  const { agregar, quitar, cantidadDe } = useCarrito()
  const [detalleAbierto, setDetalleAbierto] = useState(false)
  const dialogoRef = useRef<HTMLDialogElement>(null)
  const cant = cantidadDe(producto.id)

  useEffect(() => {
    const d = dialogoRef.current
    if (!d) return
    if (detalleAbierto && !d.open) d.showModal()
    if (!detalleAbierto && d.open) d.close()
  }, [detalleAbierto])

  return (
    <>
      <article className={styles.card}>
        <div
          className={styles.visual}
          style={{ '--tono': producto.tono } as CSSProperties}
          onClick={() => setDetalleAbierto(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setDetalleAbierto(true)
            }
          }}
          aria-label={`Ver detalle de ${producto.nombre}`}
        >
          {producto.imagen ? (
            <img src={producto.imagen} alt={producto.nombre} className={styles.imagen} />
          ) : (
            <>
              <span className={styles.sol} aria-hidden="true" />
              <div className={styles.iconoCentro}>
                <IconoCategoria categoria={producto.categoria} size={88} />
              </div>
            </>
          )}

          {producto.destacado && (
            <span className={styles.sello}>
              <small>Lumiere</small>
              <strong>TOP</strong>
            </span>
          )}
        </div>

        <div className={styles.cuerpo}>
          <h3 title={producto.nombre}>{producto.nombre}</h3>

          <div className={styles.descBloque}>
            <TextoExpandible
              texto={producto.descripcion}
              lineas={2}
              className={styles.desc}
              alVerMas={() => setDetalleAbierto(true)}
            />
          </div>

          <div className={styles.pie}>
            <strong className={styles.precio}>S/ {producto.precio.toFixed(2)}</strong>

            {cant === 0 ? (
              <button
                type="button"
                className={styles.btnMas}
                onClick={() => agregar(producto)}
                aria-label={`Agregar ${producto.nombre}`}
              >
                +
              </button>
            ) : (
              <div className={styles.contador}>
                <button type="button" onClick={() => quitar(producto.id)} aria-label="Quitar uno">
                  −
                </button>
                <span>{cant}</span>
                <button type="button" onClick={() => agregar(producto)} aria-label="Agregar uno">
                  +
                </button>
              </div>
            )}
          </div>
        </div>
      </article>

      <dialog
        ref={dialogoRef}
        className={styles.modal}
        aria-labelledby={`prod-titulo-${producto.id}`}
        onClose={() => setDetalleAbierto(false)}
      >
        <div className={styles.modalVisual} style={{ '--tono': producto.tono } as CSSProperties}>
          <span className={styles.sol} aria-hidden="true" />
          <IconoCategoria categoria={producto.categoria} size={84} />
          <button
            type="button"
            className={styles.modalCerrar}
            onClick={() => setDetalleAbierto(false)}
            aria-label="Cerrar detalle"
          >
            ×
          </button>
        </div>

        <div className={styles.modalCuerpo}>
          <p className={styles.modalCat}>{ETIQUETA_CATEGORIA[producto.categoria]} · Dulcería Lumiere</p>
          <h2 id={`prod-titulo-${producto.id}`}>{producto.nombre}</h2>
          <p className={styles.modalDesc}>{producto.descripcion}</p>

          <div className={styles.modalPie}>
            <strong className={styles.modalPrecio}>S/ {producto.precio.toFixed(2)}</strong>
            {cant === 0 ? (
              <button type="button" className={styles.agregarGrande} onClick={() => agregar(producto)}>
                + Agregar al pedido
              </button>
            ) : (
              <div className={styles.contador}>
                <button type="button" onClick={() => quitar(producto.id)} aria-label="Quitar uno">
                  −
                </button>
                <span>{cant}</span>
                <button type="button" onClick={() => agregar(producto)} aria-label="Agregar uno">
                  +
                </button>
              </div>
            )}
          </div>
        </div>
      </dialog>
    </>
  )
}
