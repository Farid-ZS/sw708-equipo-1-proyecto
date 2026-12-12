import { createContext, useContext } from 'react'
import type { ProductoConfiteria } from '../services/api.ts'

export interface ItemCarrito {
  producto: ProductoConfiteria
  cantidad: number
}

export interface CarritoCtx {
  items: ItemCarrito[]
  totalItems: number
  totalPrecio: number
  agregar: (producto: ProductoConfiteria) => void
  quitar: (productoId: number) => void
  eliminar: (productoId: number) => void
  vaciar: () => void
  cantidadDe: (productoId: number) => number
  abrirCarrito: () => void
  cerrarCarrito: () => void
}

export const CarritoContext = createContext<CarritoCtx | null>(null)

export function useCarrito() {
  const ctx = useContext(CarritoContext)
  if (!ctx) throw new Error('useCarrito debe usarse dentro de <CarritoProvider>')
  return ctx
}
