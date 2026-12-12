import { QRCodeSVG } from 'qrcode.react'
import logo from '../../assets/images/logo_lumiere.png'
import { contenidoQr } from '../../utils/compra.ts'
import styles from './BoletoDigital.module.scss'

export interface DatosBoleto {
  reservaId: string
  funcionId: number | string
  asiento: string
  pelicula: string
  clasificacion?: string
  sede: string
  sala: string
  fecha: string
  hora: string
  formato: string
  idioma: string
  tipo?: string
  precio?: number
  titular: string
  codigoCompra?: string
}

function fechaBonita(iso: string) {
  const d = new Date(`${iso}T00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function BoletoDigital({ datos }: { datos: DatosBoleto }) {
  const fila = datos.asiento.replace(/\d+/g, '')
  const numero = datos.asiento.replace(/\D+/g, '')

  return (
    <div className={styles.contenedor}>
    <article className={styles.boleto} aria-label={`Entrada butaca ${datos.asiento}`}>
      <div className={styles.cuerpo}>
        <header className={styles.top}>
          <img src={logo} alt="Lumiere" className={styles.logo} />
          <span className={styles.admite}>Admite 1 · {datos.tipo ?? 'General'}</span>
        </header>

        <h3 className={styles.titulo}>
          {datos.pelicula}
          {datos.clasificacion && <small>{datos.clasificacion}</small>}
        </h3>
        <p className={styles.formato}>
          {datos.formato} · {datos.idioma}
        </p>

        <dl className={styles.datos}>
          <div>
            <dt>Fecha</dt>
            <dd>{fechaBonita(datos.fecha)}</dd>
          </div>
          <div>
            <dt>Hora</dt>
            <dd>{datos.hora}</dd>
          </div>
          <div>
            <dt>Sala</dt>
            <dd>{datos.sala.replace(/^Sala\s*/i, '')}</dd>
          </div>
          <div>
            <dt>Fila</dt>
            <dd>{fila}</dd>
          </div>
          <div>
            <dt>Butaca</dt>
            <dd>{numero}</dd>
          </div>
        </dl>

        <p className={styles.sede}>{datos.sede}</p>
        <p className={styles.titular}>
          Titular: <strong>{datos.titular}</strong>
          {datos.precio !== undefined && <span> · S/ {datos.precio.toFixed(2)}</span>}
        </p>
      </div>

      <div className={styles.talon}>
        <div className={styles.qr}>
          <QRCodeSVG
            value={contenidoQr(datos.reservaId, datos.funcionId, datos.asiento)}
            size={112}
            level="M"
            bgColor="#ffffff"
            fgColor="#120e09"
          />
        </div>
        <span className={styles.escanea}>Muestra este QR en la entrada de la sala</span>
        <code className={styles.codigo}>{datos.codigoCompra ?? datos.reservaId.slice(0, 13).toUpperCase()}</code>
      </div>
    </article>
    </div>
  )
}
