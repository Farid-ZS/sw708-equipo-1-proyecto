import type { MapaAsientosResponse } from '../../services/api.ts'
import styles from './MapaSala.module.scss'

/** Divide las columnas en bloques con pasillos: [1-2] · [3-8] · [9-10] en una sala de 10. */
export function bloquesDeColumnas(columnas: number[]): number[][] {
  if (columnas.length < 8) return [columnas]
  return [columnas.slice(0, 2), columnas.slice(2, -2), columnas.slice(-2)]
}

/** Butacas para silla de ruedas: extremos de la última fila (junto a la salida). */
export function esAccesible(mapa: MapaAsientosResponse, codigo: string): boolean {
  const ultima = mapa.filas[mapa.filas.length - 1]
  const cols = mapa.columnas
  const extremos = [cols[0], cols[1], cols[cols.length - 2], cols[cols.length - 1]]
  return extremos.some((n) => codigo === `${ultima}${n}`)
}

/**
 * Butacas que quedarían sueltas: libres, entre dos butacas tomadas del mismo bloque
 * y al menos uno de ellos elegido por el usuario. Los cines no permiten dejarlas.
 */
export function asientosSueltos(mapa: MapaAsientosResponse, seleccionados: string[]): string[] {
  const sueltos: string[] = []
  const ocupado = (c: string) => mapa.ocupados.includes(c)
  const elegido = (c: string) => seleccionados.includes(c)
  const tomado = (c: string) => ocupado(c) || elegido(c)

  for (const fila of mapa.filas) {
    for (const bloque of bloquesDeColumnas(mapa.columnas)) {
      if (bloque.length < 3) continue
      bloque.forEach((num, i) => {
        const codigo = `${fila}${num}`
        if (tomado(codigo)) return
        // Junto al pasillo no cuenta: ahí una butaca libre sí se vende sola
        if (i === 0 || i === bloque.length - 1) return
        const izq = `${fila}${bloque[i - 1]}`
        const der = `${fila}${bloque[i + 1]}`
        if (tomado(izq) && tomado(der) && (elegido(izq) || elegido(der))) sueltos.push(codigo)
      })
    }
  }
  return sueltos
}

function IconoSilla() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
      <circle cx="11" cy="4" r="2" />
      <path d="M10 7.5h2v5h4.5l2.4 5.2-1.8.8-1.9-4H10z" />
      <path d="M8.2 10.4A5.5 5.5 0 1 0 15 18h-2.1a3.5 3.5 0 1 1-5-5.8z" />
    </svg>
  )
}

interface Props {
  mapa: MapaAsientosResponse
  seleccionados: string[]
  sueltos?: string[]
  onAlternar: (codigo: string) => void
}

export function MapaSala({ mapa, seleccionados, sueltos = [], onAlternar }: Props) {
  const bloques = bloquesDeColumnas(mapa.columnas)

  return (
    <div className={styles.sala}>
      <div className={styles.pantallaWrap} aria-hidden="true">
        <div className={styles.pantalla} />
        <span className={styles.pantallaTexto}>Pantalla</span>
      </div>

      <div className={styles.scroll}>
        <div className={styles.mapa} role="group" aria-label="Mapa de asientos">
          <div className={styles.fila} aria-hidden="true">
            <span className={styles.letra} />
            {bloques.map((b, i) => (
              <div key={i} className={styles.bloque}>
                {b.map((n) => (
                  <span key={n} className={styles.numCol}>
                    {n}
                  </span>
                ))}
              </div>
            ))}
            <span className={styles.letra} />
          </div>

          {mapa.filas.map((fila) => (
            <div key={fila} className={styles.fila}>
              <span className={styles.letra}>{fila}</span>
              {bloques.map((bloque, i) => (
                <div key={i} className={styles.bloque}>
                  {bloque.map((num) => {
                    const codigo = `${fila}${num}`
                    const ocupado = mapa.ocupados.includes(codigo)
                    const elegido = seleccionados.includes(codigo)
                    const accesible = esAccesible(mapa, codigo)
                    const suelto = sueltos.includes(codigo)
                    const clase = [
                      styles.butaca,
                      ocupado ? styles.ocupada : elegido ? styles.elegida : styles.libre,
                      accesible ? styles.accesible : '',
                      suelto ? styles.suelta : '',
                    ].join(' ')
                    return (
                      <button
                        key={codigo}
                        type="button"
                        disabled={ocupado}
                        aria-pressed={elegido}
                        aria-label={`Butaca ${codigo}${accesible ? ' para silla de ruedas' : ''}, ${
                          ocupado ? 'ocupada' : elegido ? 'seleccionada' : 'disponible'
                        }`}
                        title={`${codigo}${accesible ? ' · Silla de ruedas' : ''}`}
                        className={clase}
                        onClick={() => onAlternar(codigo)}
                      >
                        {accesible && !ocupado ? <IconoSilla /> : elegido ? codigo : ''}
                      </button>
                    )
                  })}
                </div>
              ))}
              <span className={styles.letra}>{fila}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.entrada} aria-hidden="true">
        <span>⟵ Entrada / Salida</span>
      </div>

      <ul className={styles.leyenda}>
        <li>
          <i className={`${styles.muestra} ${styles.libre}`} /> Disponible ({mapa.disponibles})
        </li>
        <li>
          <i className={`${styles.muestra} ${styles.elegida}`} /> Tu selección ({seleccionados.length})
        </li>
        <li>
          <i className={`${styles.muestra} ${styles.ocupada}`} /> Ocupada ({mapa.ocupados.length})
        </li>
        <li>
          <i className={`${styles.muestra} ${styles.libre} ${styles.accesible}`}>
            <IconoSilla />
          </i>{' '}
          Silla de ruedas
        </li>
      </ul>
    </div>
  )
}
