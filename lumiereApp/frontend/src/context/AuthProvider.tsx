import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Acceso } from '../components/Acceso/Acceso.tsx'
import { api } from '../services/api.ts'
import type { UsuarioAuth } from '../services/api.ts'
import { AuthContext } from './authContext.ts'

const CLAVE_AUTH = 'lumiere.auth'

interface SesionGuardada {
  token: string
  usuario: UsuarioAuth
}

function leerSesion(): SesionGuardada | null {
  try {
    const raw = localStorage.getItem(CLAVE_AUTH)
    if (!raw) return null
    return JSON.parse(raw) as SesionGuardada
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<SesionGuardada | null>(leerSesion)
  const [accesoAbierto, setAccesoAbierto] = useState(false)
  const [avisoAcceso, setAvisoAcceso] = useState<string | null>(null)
  const accionPendiente = useRef<(() => void) | null>(null)

  const guardar = (nueva: SesionGuardada | null) => {
    setSesion(nueva)
    try {
      if (nueva) localStorage.setItem(CLAVE_AUTH, JSON.stringify(nueva))
      else localStorage.removeItem(CLAVE_AUTH)
    } catch {
      // Sin almacenamiento disponible.
    }
  }

  const completarAcceso = () => {
    setAccesoAbierto(false)
    setAvisoAcceso(null)
    const pendiente = accionPendiente.current
    accionPendiente.current = null
    pendiente?.()
  }

  const iniciarSesion = async (correo: string, clave: string) => {
    const res = await api.login(correo, clave)
    guardar(res)
    completarAcceso()
  }

  const registrar = async (nombre: string, correo: string, clave: string) => {
    const res = await api.register(nombre, correo, clave)
    guardar(res)
    completarAcceso()
  }

  const cerrarSesion = async () => {
    if (sesion?.token) {
      await api.logout(sesion.token).catch(() => {})
    }
    guardar(null)
  }

  const abrirAcceso = (mensaje?: string) => {
    accionPendiente.current = null
    setAvisoAcceso(mensaje ?? null)
    setAccesoAbierto(true)
  }

  const requerirUsuario = (accion: () => void, mensaje?: string) => {
    if (sesion?.usuario) {
      accion()
      return
    }
    accionPendiente.current = accion
    setAvisoAcceso(mensaje ?? 'Inicia sesión o crea tu cuenta para continuar con tu compra.')
    setAccesoAbierto(true)
  }

  return (
    <AuthContext.Provider
      value={{
        usuario: sesion?.usuario ?? null,
        token: sesion?.token ?? null,
        iniciarSesion,
        registrar,
        cerrarSesion,
        abrirAcceso,
        requerirUsuario,
      }}
    >
      {children}
      <Acceso
        abierto={accesoAbierto}
        aviso={avisoAcceso}
        alCerrar={() => {
          setAccesoAbierto(false)
          setAvisoAcceso(null)
          accionPendiente.current = null
        }}
      />
    </AuthContext.Provider>
  )
}
