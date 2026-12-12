import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import logo from '../../assets/images/logo_lumiere.png'
import { useAuth } from '../../context/authContext.ts'
import { ApiError } from '../../services/api.ts'
import styles from './Acceso.module.scss'

type Vista = 'iniciar' | 'crear' | 'olvide'

interface Props {
  abierto: boolean
  aviso?: string | null
  alCerrar: () => void
}

export function Acceso({ abierto, aviso, alCerrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const { iniciarSesion, registrar } = useAuth()

  const [vista, setVista] = useState<Vista>('iniciar')
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [claveConfirmar, setClaveConfirmar] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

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

  const cambiarVista = (nueva: Vista) => {
    setVista(nueva)
    setError(null)
    setMensaje(null)
  }

  const enviarLogin = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setEnviando(true)
    try {
      await iniciarSesion(correo, clave)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión')
    } finally {
      setEnviando(false)
    }
  }

  const enviarRegistro = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (clave !== claveConfirmar) {
      setError('Las contraseñas no coinciden')
      return
    }
    setEnviando(true)
    try {
      await registrar(nombre, correo, clave)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear la cuenta')
    } finally {
      setEnviando(false)
    }
  }

  const enviarRecuperar = (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setMensaje(`Si existe una cuenta con ${correo}, enviaremos instrucciones de recuperación.`)
  }

  return (
    <dialog
      ref={dialogo}
      className={styles.dialogo}
      aria-labelledby="acceso-titulo"
      onClose={() => {
        cambiarVista('iniciar')
        alCerrar()
      }}
    >
      <div className={styles.cabecera}>
        <img src={logo} alt="Lumiere Cines" className={styles.logo} />
        <button type="button" className={styles.cerrar} onClick={alCerrar} aria-label="Cerrar">
          ×
        </button>
      </div>

      {vista === 'iniciar' && (
        <>
          <h2 id="acceso-titulo">Iniciar sesión</h2>
          <p className={styles.ayuda}>
            {aviso ?? 'Entra con tu cuenta Lumiere para comprar entradas, pedir dulcería y ver tus reservas.'}
          </p>

          {error && <p className={styles.alertaError}>{error}</p>}

          <form className={styles.formulario} onSubmit={enviarLogin}>
            <label>
              Correo electrónico
              <input
                type="email"
                name="correo"
                autoComplete="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                required
              />
            </label>
            <label>
              Contraseña
              <input
                type="password"
                name="clave"
                autoComplete="current-password"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                required
              />
            </label>

            <button type="button" className={styles.enlace} onClick={() => cambiarVista('olvide')}>
              ¿Olvidaste tu contraseña?
            </button>

            <button type="submit" className={styles.primario} disabled={enviando}>
              {enviando ? 'Ingresando…' : 'Iniciar sesión'}
            </button>
          </form>

          <div className={styles.demoBox}>
            <p>Accesos rápidos de prueba:</p>
            <button
              type="button"
              className={styles.demoBtn}
              onClick={() => {
                setCorreo('cliente@lumiere.pe')
                setClave('lumiere123')
              }}
            >
              Cliente: cliente@lumiere.pe
            </button>
            <button
              type="button"
              className={styles.demoBtn}
              onClick={() => {
                setCorreo('admin@lumiere.pe')
                setClave('lumiere123')
              }}
            >
              Admin: admin@lumiere.pe
            </button>
          </div>

          <p className={styles.pie}>
            ¿No tienes cuenta?{' '}
            <button type="button" className={styles.enlace} onClick={() => cambiarVista('crear')}>
              Crea una aquí
            </button>
          </p>
        </>
      )}

      {vista === 'crear' && (
        <>
          <h2 id="acceso-titulo">Crear cuenta</h2>
          <p className={styles.ayuda}>Regístrate en segundos para reservar butacas y acumular beneficios.</p>

          {error && <p className={styles.alertaError}>{error}</p>}

          <form className={styles.formulario} onSubmit={enviarRegistro}>
            <label>
              Nombre completo
              <input
                type="text"
                name="nombre"
                autoComplete="name"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required
              />
            </label>
            <label>
              Correo electrónico
              <input
                type="email"
                name="correo"
                autoComplete="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                required
              />
            </label>
            <label>
              Contraseña
              <input
                type="password"
                name="clave"
                autoComplete="new-password"
                minLength={6}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                required
              />
            </label>
            <label>
              Confirmar contraseña
              <input
                type="password"
                name="claveConfirmar"
                autoComplete="new-password"
                minLength={6}
                value={claveConfirmar}
                onChange={(e) => setClaveConfirmar(e.target.value)}
                required
              />
            </label>

            <button type="submit" className={styles.primario} disabled={enviando}>
              {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
            </button>
          </form>

          <p className={styles.pie}>
            ¿Ya tienes cuenta?{' '}
            <button type="button" className={styles.enlace} onClick={() => cambiarVista('iniciar')}>
              Inicia sesión
            </button>
          </p>
        </>
      )}

      {vista === 'olvide' && (
        <>
          <h2 id="acceso-titulo">Recuperar contraseña</h2>
          <p className={styles.ayuda}>Te enviaremos un enlace a tu correo para restablecerla.</p>

          {mensaje && <p className={styles.alertaOk}>{mensaje}</p>}

          <form className={styles.formulario} onSubmit={enviarRecuperar}>
            <label>
              Correo electrónico
              <input
                type="email"
                name="correo"
                autoComplete="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                required
              />
            </label>

            <button type="submit" className={styles.primario}>
              Enviar enlace
            </button>
          </form>

          <p className={styles.pie}>
            <button type="button" className={styles.enlace} onClick={() => cambiarVista('iniciar')}>
              Volver a iniciar sesión
            </button>
          </p>
        </>
      )}
    </dialog>
  )
}
