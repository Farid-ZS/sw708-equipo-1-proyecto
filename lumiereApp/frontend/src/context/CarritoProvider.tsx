import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { CarritoDrawer } from '../components/CarritoDrawer/CarritoDrawer.tsx'
import type { ProductoConfiteria } from '../services/api.ts'
import { CarritoContext } from './carritoContext.ts'
import type { ItemCarrito } from './carritoContext.ts'

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>([])
  const [abierto, setAbierto] = useState(false)

  const agregar = (producto: ProductoConfiteria) => {
    if (!items.some((i) => i.producto.id === producto.id)) {
      toast.success(`${producto.nombre} agregado`, {
        action: { label: 'Ver pedido', onClick: () => setAbierto(true) },
      })
    }
    setItems((prev) => {
      const existe = prev.find((i) => i.producto.id === producto.id)
      if (existe) {
        return prev.map((i) =>
          i.producto.id === producto.id ? { ...i, cantidad: i.cantidad + 1 } : i
        )
      }
      return [...prev, { producto, cantidad: 1 }]
    })
  }

  const quitar = (productoId: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.producto.id === productoId ? { ...i, cantidad: i.cantidad - 1 } : i))
        .filter((i) => i.cantidad > 0)
    )
  }

  const eliminar = (productoId: number) => {
    setItems((prev) => prev.filter((i) => i.producto.id !== productoId))
  }

  const vaciar = () => setItems([])

  const cantidadDe = (productoId: number) =>
    items.find((i) => i.producto.id === productoId)?.cantidad ?? 0

  const totalItems = useMemo(() => items.reduce((acc, i) => acc + i.cantidad, 0), [items])
  const totalPrecio = useMemo(
    () => Number(items.reduce((acc, i) => acc + i.producto.precio * i.cantidad, 0).toFixed(2)),
    [items]
  )

  return (
    <CarritoContext.Provider
      value={{
        items,
        totalItems,
        totalPrecio,
        agregar,
        quitar,
        eliminar,
        vaciar,
        cantidadDe,
        abrirCarrito: () => setAbierto(true),
        cerrarCarrito: () => setAbierto(false),
      }}
    >
      {children}
      <CarritoDrawer abierto={abierto} alCerrar={() => setAbierto(false)} />
    </CarritoContext.Provider>
  )
}
