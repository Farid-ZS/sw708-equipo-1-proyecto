import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  formatearTarjeta,
  luhnValido,
  marcaTarjeta,
  soles,
  vencimientoValido,
} from '../../utils/compra.ts'
import type { MetodoPago } from '../../utils/compra.ts'
import styles from './FormPago.module.scss'

interface Props {
  total: number
  procesando: boolean
  titularSugerido: string
  onPagar: (metodo: MetodoPago, referencia: string) => void
}

const ETIQUETA_MARCA = { visa: 'VISA', mastercard: 'Mastercard', amex: 'AMEX', diners: 'Diners' }

export function FormPago({ total, procesando, titularSugerido, onPagar }: Props) {
  const [metodo, setMetodo] = useState<MetodoPago>('tarjeta')
  const [numero, setNumero] = useState('')
  const [nombre, setNombre] = useState(titularSugerido.toUpperCase())
  const [venc, setVenc] = useState('')
  const [cvv, setCvv] = useState('')
  const [celular, setCelular] = useState('')
  const [codigoYape, setCodigoYape] = useState('')
  const [acepta, setAcepta] = useState(false)
  const [errores, setErrores] = useState<Record<string, string>>({})

  const marca = marcaTarjeta(numero)

  const validar = () => {
    const e: Record<string, string> = {}
    if (metodo === 'tarjeta') {
      if (!luhnValido(numero)) e.numero = 'Número de tarjeta inválido.'
      if (nombre.trim().length < 3) e.nombre = 'Escribe el nombre como figura en la tarjeta.'
      if (!vencimientoValido(venc)) e.venc = 'Fecha inválida o vencida (MM/AA).'
      if (!/^\d{3,4}$/.test(cvv)) e.cvv = 'CVV de 3 o 4 dígitos.'
    } else {
      if (!/^9\d{8}$/.test(celular)) e.celular = 'Celular peruano de 9 dígitos (empieza con 9).'
      if (!/^\d{6}$/.test(codigoYape)) e.codigoYape = 'Código de aprobación de 6 dígitos.'
    }
    if (!acepta) e.acepta = 'Debes aceptar los términos para continuar.'
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const enviar = (ev: FormEvent) => {
    ev.preventDefault()
    if (!validar()) return
    const referencia =
      metodo === 'tarjeta'
        ? `${marca ? ETIQUETA_MARCA[marca] : 'Tarjeta'} •••• ${numero.replace(/\D/g, '').slice(-4)}`
        : `Yape ••• ${celular.slice(-3)}`
    onPagar(metodo, referencia)
  }

  return (
    <form className={styles.form} onSubmit={enviar} noValidate>
      <p className={styles.demo}>
        <strong>Pago de demostración.</strong> No se hace ningún cargo real. Prueba con la tarjeta{' '}
        <code>4111 1111 1111 1111</code>, cualquier fecha futura y CVV <code>123</code>.
      </p>

      <div className={styles.metodos} role="radiogroup" aria-label="Medio de pago">
        <button
          type="button"
          role="radio"
          aria-checked={metodo === 'tarjeta'}
          className={metodo === 'tarjeta' ? styles.metodoActivo : styles.metodo}
          onClick={() => setMetodo('tarjeta')}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
            <rect x="2.5" y="5" width="19" height="14" rx="2" />
            <path d="M2.5 10h19M6 15h4" />
          </svg>
          Tarjeta crédito / débito
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={metodo === 'yape'}
          className={metodo === 'yape' ? styles.metodoActivo : styles.metodo}
          onClick={() => setMetodo('yape')}
        >
          <span className={styles.yapeLogo}>Y</span>
          Yape / Plin
        </button>
      </div>

      {metodo === 'tarjeta' ? (
        <>
          <label className={styles.campo}>
            <span className={styles.etiquetaMarca}>
              Número de tarjeta {marca && <em>{ETIQUETA_MARCA[marca]}</em>}
            </span>
            <input
              inputMode="numeric"
              autoComplete="off"
              placeholder="1234 5678 9012 3456"
              value={numero}
              onChange={(e) => setNumero(formatearTarjeta(e.target.value))}
              aria-invalid={Boolean(errores.numero)}
            />
            {errores.numero && <small>{errores.numero}</small>}
          </label>

          <label className={styles.campo}>
            Nombre en la tarjeta
            <input
              autoComplete="off"
              value={nombre}
              onChange={(e) => setNombre(e.target.value.toUpperCase().slice(0, 26))}
              aria-invalid={Boolean(errores.nombre)}
            />
            {errores.nombre && <small>{errores.nombre}</small>}
          </label>

          <div className={styles.doble}>
            <label className={styles.campo}>
              Vencimiento
              <input
                inputMode="numeric"
                autoComplete="off"
                placeholder="MM/AA"
                value={venc}
                onChange={(e) => {
                  const d = e.target.value.replace(/\D/g, '').slice(0, 4)
                  setVenc(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d)
                }}
                aria-invalid={Boolean(errores.venc)}
              />
              {errores.venc && <small>{errores.venc}</small>}
            </label>
            <label className={styles.campo}>
              CVV
              <input
                inputMode="numeric"
                autoComplete="off"
                placeholder="123"
                value={cvv}
                onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                aria-invalid={Boolean(errores.cvv)}
              />
              {errores.cvv && <small>{errores.cvv}</small>}
            </label>
          </div>
        </>
      ) : (
        <>
          <div className={styles.yapeInfo}>
            <p>
              1. Abre tu app Yape y entra a <strong>“Código de aprobación”</strong>.
              <br />
              2. Escribe tu celular y el código de 6 dígitos. (En esta demo sirve cualquiera.)
            </p>
          </div>
          <div className={styles.doble}>
            <label className={styles.campo}>
              Celular
              <input
                inputMode="numeric"
                placeholder="987654321"
                value={celular}
                onChange={(e) => setCelular(e.target.value.replace(/\D/g, '').slice(0, 9))}
                aria-invalid={Boolean(errores.celular)}
              />
              {errores.celular && <small>{errores.celular}</small>}
            </label>
            <label className={styles.campo}>
              Código de aprobación
              <input
                inputMode="numeric"
                placeholder="123456"
                value={codigoYape}
                onChange={(e) => setCodigoYape(e.target.value.replace(/\D/g, '').slice(0, 6))}
                aria-invalid={Boolean(errores.codigoYape)}
              />
              {errores.codigoYape && <small>{errores.codigoYape}</small>}
            </label>
          </div>
        </>
      )}

      <label className={styles.check}>
        <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
        <span>
          Acepto los <a href="/terminos-y-condiciones" target="_blank">términos y condiciones</a> y la política de
          cambios y devoluciones.
        </span>
      </label>
      {errores.acepta && <small className={styles.errorSuelto}>{errores.acepta}</small>}

      <button type="submit" className={styles.pagar} disabled={procesando}>
        {procesando ? (
          <>
            <span className={styles.spinner} /> Procesando pago…
          </>
        ) : (
          <>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            Pagar {soles(total)}
          </>
        )}
      </button>
      <p className={styles.seguro}>Conexión segura · Tus datos de pago no se guardan</p>
    </form>
  )
}
