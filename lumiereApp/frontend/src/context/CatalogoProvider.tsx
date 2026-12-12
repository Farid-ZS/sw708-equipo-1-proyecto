import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { peliculas as peliculasMock } from '../data/peliculas.mock.ts'
import type { Pelicula } from '../data/peliculas.mock.ts'
import { sedes as sedesMock } from '../data/sedes.mock.ts'
import type { Sede } from '../data/sedes.mock.ts'
import { funciones as funcionesMock } from '../data/funciones.mock.ts'
import { api } from '../services/api.ts'
import type { FuncionApi, ProductoConfiteria } from '../services/api.ts'
import { CatalogoContext } from './catalogoContext.ts'

const FUNCIONES_FALLBACK: FuncionApi[] = funcionesMock.map((f) => ({
  ...f,
  sala: `Sala ${(f.id % 6) + 1}`,
  precio: f.formato === '3D' ? 28 : 21,
}))

export function CatalogoProvider({ children }: { children: ReactNode }) {
  const [peliculas, setPeliculas] = useState<Pelicula[]>(peliculasMock)
  const [sedes, setSedes] = useState<Sede[]>(sedesMock)
  const [funciones, setFunciones] = useState<FuncionApi[]>(FUNCIONES_FALLBACK)
  const [productos, setProductos] = useState<ProductoConfiteria[]>([])
  const [cargando, setCargando] = useState(true)
  const [desdeBackend, setDesdeBackend] = useState(false)

  const recargar = useCallback(async () => {
    try {
      const [p, s, f, c] = await Promise.all([
        api.listarPeliculas(),
        api.listarSedes(),
        api.listarFunciones(),
        api.listarProductosConfiteria(),
      ])
      setPeliculas(p)
      setSedes(s)
      setFunciones(f)
      setProductos(c)
      setDesdeBackend(true)
    } catch {
      setDesdeBackend(false)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void recargar()
  }, [recargar])

  return (
    <CatalogoContext.Provider
      value={{ peliculas, sedes, funciones, productos, cargando, desdeBackend, recargar }}
    >
      {children}
    </CatalogoContext.Provider>
  )
}

