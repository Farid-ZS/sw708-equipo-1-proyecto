import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import styles from './Modal.module.scss'

interface Props {
  abierto: boolean
  alCerrar: () => void
  titulo?: string
  children: ReactNode
  /** "video" quita el padding y oscurece más el fondo. */
  variante?: 'normal' | 'video' | 'ancho'
  /** Si es false, Esc y el clic afuera no cierran (p. ej. tiempo agotado). */
  cerrable?: boolean
}

export function Modal({ abierto, alCerrar, titulo, children, variante = 'normal', cerrable = true }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (abierto && !d.open) d.showModal()
    if (!abierto && d.open) d.close()
  }, [abierto])

  return createPortal(
    <dialog
      ref={ref}
      className={variante === 'normal' ? styles.modal : `${styles.modal} ${styles[variante]}`}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault()
        if (cerrable) alCerrar()
      }}
      onClick={(e) => {
        if (cerrable && e.target === e.currentTarget) alCerrar()
      }}
    >
      {abierto && (
        <div className={styles.caja}>
          {(titulo || cerrable) && (
            <header className={styles.cabecera}>
              {titulo && <h2>{titulo}</h2>}
              {cerrable && (
                <button type="button" className={styles.cerrar} onClick={alCerrar} aria-label="Cerrar">
                  ×
                </button>
              )}
            </header>
          )}
          {children}
        </div>
      )}
    </dialog>,
    document.body,
  )
}

interface ConfirmarProps {
  abierto: boolean
  titulo: string
  children: ReactNode
  textoConfirmar: string
  peligro?: boolean
  cargando?: boolean
  onConfirmar: () => void
  onCancelar: () => void
}

export function ModalConfirmar({ abierto, titulo, children, textoConfirmar, peligro, cargando, onConfirmar, onCancelar }: ConfirmarProps) {
  return (
    <Modal abierto={abierto} alCerrar={onCancelar} titulo={titulo}>
      <div className={styles.texto}>{children}</div>
      <div className={styles.acciones}>
        <button type="button" className={styles.btnSec} onClick={onCancelar} disabled={cargando}>
          Volver
        </button>
        <button
          type="button"
          className={peligro ? styles.btnPeligro : styles.btnPri}
          onClick={onConfirmar}
          disabled={cargando}
        >
          {cargando ? 'Procesando…' : textoConfirmar}
        </button>
      </div>
    </Modal>
  )
}
