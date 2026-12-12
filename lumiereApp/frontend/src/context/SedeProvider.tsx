import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { SedeSelector } from '../components/SedeSelector/SedeSelector.tsx'
import type { Sede } from '../data/sedes.mock.ts'
import { useCatalogo } from './catalogoContext.ts'
import { Contexto } from './sedeContext.ts'

const CLAVE = 'lumiere.sede'

function leerSedeIdGuardada(): number | null {
  try {
    const id = Number(localStorage.getItem(CLAVE))
    return Number.isInteger(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

export function SedeProvider({ children }: { children: ReactNode }) {
  const { sedes } = useCatalogo()
  const [sedeId, setSedeId] = useState<number | null>(leerSedeIdGuardada)
  const [selectorAbierto, setSelectorAbierto] = useState(false)
  const accionPendiente = useRef<(() => void) | null>(null)

  const sede: Sede | null = sedes.find((s) => s.id === sedeId) ?? null

  const seleccionarSede = (nueva: Sede) => {
    setSedeId(nueva.id)
    setSelectorAbierto(false)
    try {
      localStorage.setItem(CLAVE, String(nueva.id))
    } catch {
      // Sin almacenamiento: la sede vale solo para esta sesión.
    }
    const pendiente = accionPendiente.current
    accionPendiente.current = null
    pendiente?.()
  }

  const cambiarSede = () => {
    accionPendiente.current = null
    setSelectorAbierto(true)
  }

  const requerirSede = (accion: () => void) => {
    if (sede) {
      accion()
      return
    }
    accionPendiente.current = accion
    setSelectorAbierto(true)
  }

  return (
    <Contexto.Provider value={{ sede, cambiarSede, seleccionarSede, requerirSede }}>
      {children}
      <SedeSelector
        abierto={selectorAbierto}
        sedeActual={sede}
        alElegir={seleccionarSede}
        alCerrar={() => {
          setSelectorAbierto(false)
          accionPendiente.current = null
        }}
      />
    </Contexto.Provider>
  )
}
