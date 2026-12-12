import { createContext, useContext } from 'react'
import type { UsuarioAuth } from '../services/api.ts'

export interface AuthCtx {
  usuario: UsuarioAuth | null
  token: string | null
  iniciarSesion: (correo: string, clave: string) => Promise<void>
  registrar: (nombre: string, correo: string, clave: string) => Promise<void>
  cerrarSesion: () => Promise<void>
  /** Abre el panel lateral de inicio de sesión / registro. */
  abrirAcceso: (mensaje?: string) => void
  /**
   * Si hay usuario autenticado ejecuta `accion` de inmediato;
   * si no, abre el panel de acceso y la ejecuta apenas inicie sesión.
   */
  requerirUsuario: (accion: () => void, mensaje?: string) => void
}

export const AuthContext = createContext<AuthCtx | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
