import { Link } from 'react-router-dom'
import styles from './InfoPagina.module.scss'

export interface ContenidoInfo {
  etiqueta: string
  titulo: string
  resumen: string
  secciones: Array<{ subtitulo: string; parrafo: string }>
}

export const PAGINAS_INFO: Record<string, ContenidoInfo> = {
  '/quienes-somos': {
    etiqueta: 'Lumiere Cines',
    titulo: 'Quiénes somos',
    resumen: 'Una cadena peruana pensada para vivir el cine con sonido envolvente, proyección láser y confitería artesanal.',
    secciones: [
      {
        subtitulo: 'Nuestra historia',
        parrafo:
          'Nacimos con el objetivo de devolver la magia clásica de las grandes salas de estreno, combinando arquitectura Art Deco con tecnología de reserva instantánea y sin colas.',
      },
      {
        subtitulo: 'Calidad y experiencia',
        parrafo:
          'Contamos con complejos equipados con salas 2D y 3D, butacas numeradas con control de disponibilidad en tiempo real y combos preparados al momento.',
      },
    ],
  },
  '/trabaja-con-nosotros': {
    etiqueta: 'Talento Lumiere',
    titulo: 'Trabaja con nosotros',
    resumen: 'Únete a nuestros equipos de sala, dulcería, proyección y tecnología.',
    secciones: [
      {
        subtitulo: 'Áreas abiertas',
        parrafo:
          'Buscamos anfitriones de sala, baristas de dulcería, operadores de cabina y desarrolladores de software apasionados por el cine.',
      },
      {
        subtitulo: 'Cómo postular',
        parrafo: 'Envía tu CV a talento@lumiere.pe indicando tu sede preferida (Centro, Norte, Sur o Este).',
      },
    ],
  },
  '/contacto': {
    etiqueta: 'Atención al cliente',
    titulo: 'Contáctanos',
    resumen: 'Estamos disponibles todos los días de 10:00 a 22:30 para ayudarte con tus reservas y pedidos.',
    secciones: [
      {
        subtitulo: 'Canales de atención',
        parrafo: 'Correo: hola@lumiere.pe · Teléfono: (01) 555-8420 · Atención presencial en boletería de cada sede.',
      },
      {
        subtitulo: 'Funciones privadas y eventos',
        parrafo: 'Para reservas corporativas o funciones escolares escribe a eventos@lumiere.pe con al menos 7 días de anticipación.',
      },
    ],
  },
  '/preguntas-frecuentes': {
    etiqueta: 'Centro de ayuda',
    titulo: 'Preguntas frecuentes',
    resumen: 'Respuestas rápidas sobre entradas, dulcería y cancelaciones.',
    secciones: [
      {
        subtitulo: '¿Cómo recojo mi pedido de dulcería?',
        parrafo: 'Muestra el código de tu orden en el mostrador exprés de Dulcería Lumiere 15 minutos antes de tu función.',
      },
      {
        subtitulo: '¿Puedo cancelar una butaca reservada?',
        parrafo: 'Sí, desde la sección "Mis Reservas" puedes cancelar tu boleto y liberar la butaca al instante.',
      },
      {
        subtitulo: '¿Cuántas butacas puedo reservar a la vez?',
        parrafo: 'Hasta 6 butacas por transacción en el mapa interactivo de cada función.',
      },
    ],
  },
  '/como-comprar': {
    etiqueta: 'Guía rápida',
    titulo: 'Cómo comprar tus entradas',
    resumen: 'Reserva tus asientos y tus combos en 4 pasos sencillos.',
    secciones: [
      {
        subtitulo: '1. Elige tu cine y película',
        parrafo: 'Selecciona tu sede en el encabezado, navega por la cartelera y elige la película y horario que prefieras.',
      },
      {
        subtitulo: '2. Selecciona tus butacas y dulcería',
        parrafo: 'Elige tus asientos disponibles en la sala y, si deseas, añade combos de dulcería en la misma pantalla.',
      },
      {
        subtitulo: '3. Confirma y guarda tu código',
        parrafo: 'Al confirmar, tus boletos quedan registrados de inmediato y puedes consultarlos cuando quieras en Mis Reservas.',
      },
    ],
  },
  '/cambios-y-devoluciones': {
    etiqueta: 'Política de reservas',
    titulo: 'Cambios y devoluciones',
    resumen: 'Transparencia y flexibilidad si cambian tus planes.',
    secciones: [
      {
        subtitulo: 'Cancelación en línea',
        parrafo: 'Puedes cancelar cualquier reserva activa desde Mis Reservas. El asiento vuelve a quedar libre inmediatamente para otros espectadores.',
      },
      {
        subtitulo: 'Soporte en sala',
        parrafo: 'Si necesitas cambiar el horario o la sede de tu entrada, acércate a boletería hasta 30 minutos antes del inicio de la función.',
      },
    ],
  },
  '/terminos-y-condiciones': {
    etiqueta: 'Marco legal',
    titulo: 'Términos y condiciones',
    resumen: 'Condiciones de uso de la plataforma de reservas y confitería de Lumiere.',
    secciones: [
      {
        subtitulo: 'Reservas y concurrencia',
        parrafo: 'Cada butaca tiene garantía de exclusividad por función. Si dos usuarios intentan reservar la misma butaca simultáneamente, solo se confirma la primera solicitud procesada.',
      },
      {
        subtitulo: 'Clasificación de películas',
        parrafo: 'El ingreso a salas con clasificación M14, M18 o R está sujeto a verificación de edad según la normativa vigente.',
      },
    ],
  },
  '/politicas-de-privacidad': {
    etiqueta: 'Privacidad',
    titulo: 'Políticas de privacidad',
    resumen: 'Protegemos tus datos personales y los usamos únicamente para gestionar tus reservas.',
    secciones: [
      {
        subtitulo: 'Datos recopilados',
        parrafo: 'Almacenamos únicamente tu nombre, correo de cuenta y el historial de reservas y pedidos de confitería realizados en Lumiere.',
      },
    ],
  },
  '/politica-de-cookies': {
    etiqueta: 'Preferencias',
    titulo: 'Política de cookies',
    resumen: 'Usamos almacenamiento local del navegador para recordar tu cine favorito y tu sesión activa.',
    secciones: [
      {
        subtitulo: 'Almacenamiento esencial',
        parrafo: 'Guardamos la sede elegida (lumiere.sede) y el token de sesión (lumiere.auth) para mejorar tu experiencia sin rastreadores de terceros.',
      },
    ],
  },
}

export default function InfoPagina({ ruta }: { ruta: string }) {
  const info = PAGINAS_INFO[ruta] ?? PAGINAS_INFO['/quienes-somos']

  return (
    <section className={styles.pagina}>
      <p className={styles.eyebrow}>{info.etiqueta}</p>
      <h1>{info.titulo}</h1>
      <p className={styles.resumen}>{info.resumen}</p>

      <div className={styles.bloques}>
        {info.secciones.map((s) => (
          <article key={s.subtitulo} className={styles.bloque}>
            <h2>{s.subtitulo}</h2>
            <p>{s.parrafo}</p>
          </article>
        ))}
      </div>

      <div className={styles.pie}>
        <Link to="/peliculas" className={styles.btn}>
          Ir a Cartelera
        </Link>
        <Link to="/dulceria" className={styles.btnSec}>
          Ver Dulcería
        </Link>
      </div>
    </section>
  )
}

