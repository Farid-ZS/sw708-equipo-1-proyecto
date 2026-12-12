import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../../context/authContext.ts'
import { useCarrito } from '../../context/carritoContext.ts'
import { useSede } from '../../context/sedeContext.ts'
import logo from '../../assets/images/logo_lumiere.png'
import styles from './Header.module.scss'

const enlacesPublicos = [
  { to: '/peliculas', texto: 'Películas' },
  { to: '/dulceria', texto: 'Dulcería' },
  { to: '/nuestros-cines', texto: 'Cines' },
]

export function Header() {
  const { sede, cambiarSede } = useSede()
  const { usuario, abrirAcceso } = useAuth()
  const { totalItems, abrirCarrito } = useCarrito()
  const [menuAbierto, setMenuAbierto] = useState(false)

  const enlaces = usuario
    ? [...enlacesPublicos, { to: '/mis-reservas', texto: 'Mis Reservas' }]
    : enlacesPublicos

  return (
    <header className={styles.header} data-no-print>
      <div className={styles.inner}>
        <Link to="/" className={styles.logo} aria-label="Lumiere Cines, inicio">
          <img src={logo} alt="Lumiere Cines" />
        </Link>

        <button
          type="button"
          className={styles.hamburguesa}
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuAbierto}
          aria-controls="menu-principal"
          onClick={() => setMenuAbierto((v) => !v)}
        >
          <span className={menuAbierto ? styles.barrasX : styles.barras} />
        </button>

        <nav
          id="menu-principal"
          className={menuAbierto ? `${styles.nav} ${styles.navAbierto}` : styles.nav}
          aria-label="Principal"
          onClick={() => setMenuAbierto(false)}
        >
          {enlaces.map((enlace) => (
            <NavLink
              key={enlace.to}
              to={enlace.to}
              className={({ isActive }) => (isActive ? styles.activo : undefined)}
            >
              {enlace.texto}
              {enlace.to === '/dulceria' && totalItems > 0 && (
                <span className={styles.badge} aria-label={`${totalItems} en dulcería`}>
                  {totalItems}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className={styles.acciones}>
          {totalItems > 0 && (
            <button
              type="button"
              className={styles.bolsaBtn}
              onClick={abrirCarrito}
              aria-label={`Ver tu pedido (${totalItems})`}
              title="Tu pedido"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 8h12l-1 12H7L6 8Z" />
                <path d="M9 8V6a3 3 0 0 1 6 0v2" />
              </svg>
              <span className={styles.bolsaCantidad}>{totalItems}</span>
            </button>
          )}
          <button
            type="button"
            className={styles.sede}
            onClick={cambiarSede}
            aria-label={sede ? `Cine: ${sede.nombre}. Cambiar de cine` : 'Elegir cine'}
          >
            {sede ? sede.nombre : 'Elegir cine'}
          </button>

          {usuario ? (
            <Link to="/cuenta" className={styles.ingresar} title={usuario.correo}>
              {usuario.nombre.split(' ')[0]}
            </Link>
          ) : (
            <button type="button" className={styles.ingresar} onClick={() => abrirAcceso()}>
              Ingresar
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
