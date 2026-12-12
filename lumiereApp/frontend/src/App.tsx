import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Layout } from './components/Layout/Layout.tsx'
import { AuthProvider } from './context/AuthProvider.tsx'
import { CarritoProvider } from './context/CarritoProvider.tsx'
import { CatalogoProvider } from './context/CatalogoProvider.tsx'
import { SedeProvider } from './context/SedeProvider.tsx'
import CineDetalle from './pages/CineDetalle/CineDetalle.tsx'
import Cuenta from './pages/Cuenta/Cuenta.tsx'
import Dulceria from './pages/Dulceria/Dulceria.tsx'
import Home from './pages/Home/Home.tsx'
import InfoPagina, { PAGINAS_INFO } from './pages/InfoPagina/InfoPagina.tsx'
import MisReservas from './pages/MisReservas/MisReservas.tsx'
import NoEncontrado from './pages/NoEncontrado/NoEncontrado.tsx'
import NuestrosCines from './pages/NuestrosCines/NuestrosCines.tsx'
import PeliculaDetalle from './pages/PeliculaDetalle/PeliculaDetalle.tsx'
import Peliculas from './pages/Peliculas/Peliculas.tsx'
import ReservaFuncion from './pages/ReservaFuncion/ReservaFuncion.tsx'

// Al cambiar de página (sin #ancla) se vuelve arriba, como en una web normal.
function ArribaAlNavegar() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <CatalogoProvider>
      <AuthProvider>
        <SedeProvider>
          <CarritoProvider>
            <ArribaAlNavegar />
            <Toaster theme="dark" position="top-center" richColors closeButton />
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<Home />} />
                <Route path="/peliculas" element={<Peliculas />} />
                <Route path="/cartelera" element={<Peliculas />} />
                <Route path="/pelicula/:id" element={<PeliculaDetalle />} />
                <Route path="/funciones/:id" element={<ReservaFuncion />} />
                <Route path="/dulceria" element={<Dulceria />} />
                <Route path="/nuestros-cines" element={<NuestrosCines />} />
                <Route path="/cines/:id" element={<CineDetalle />} />
                <Route path="/mis-reservas" element={<MisReservas />} />
                <Route path="/cuenta" element={<Cuenta />} />
                {Object.keys(PAGINAS_INFO).map((ruta) => (
                  <Route key={ruta} path={ruta} element={<InfoPagina ruta={ruta} />} />
                ))}
                <Route path="*" element={<NoEncontrado />} />
              </Route>
            </Routes>
          </CarritoProvider>
        </SedeProvider>
      </AuthProvider>
    </CatalogoProvider>
  )
}
