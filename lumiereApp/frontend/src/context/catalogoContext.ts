import { createContext, useContext } from 'react'
import type { Pelicula } from '../data/peliculas.mock.ts'
import type { Sede } from '../data/sedes.mock.ts'
import type { FuncionApi, ProductoConfiteria } from '../services/api.ts'

export interface CatalogoCtx {
  peliculas: Pelicula[]
  sedes: Sede[]
  funciones: FuncionApi[]
  productos: ProductoConfiteria[]
  cargando: boolean
  desdeBackend: boolean
  recargar: () => Promise<void>
}

export const CatalogoContext = createContext<CatalogoCtx | null>(null)

export function useCatalogo() {
  const ctx = useContext(CatalogoContext)
  if (!ctx) throw new Error('useCatalogo debe usarse dentro de <CatalogoProvider>')
  return ctx
}

