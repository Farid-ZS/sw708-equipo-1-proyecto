import crypto from 'node:crypto'

export type Clasificacion = 'APT' | 'M14' | 'M18' | 'R'
export type Formato = '2D' | '3D'
export type Idioma = 'Doblada' | 'Subtitulada'
export type EstadoPelicula = 'cartelera' | 'preventa' | 'proximamente'
export type CategoriaConfiteria = 'combos' | 'canchita' | 'bebidas' | 'snacks'

export interface SedeDTO {
  id: number
  nombre: string
  ciudad: string
  direccion: string
  salas: number
  formatos: Formato[]
}

export interface PeliculaDTO {
  id: number
  titulo: string
  sinopsis: string
  generos: string[]
  duracionMin: number
  clasificacion: Clasificacion
  tono: number
  imagen?: string
  estado: EstadoPelicula
  esEstreno: boolean
  formatos: Formato[]
  fechaEstreno?: string
  director?: string
  reparto?: string[]
}

export interface FuncionDTO {
  id: number
  peliculaId: number
  sedeId: number
  sala: string
  fecha: string
  hora: string
  idioma: Idioma
  formato: Formato
  precio: number
}

export interface ProductoConfiteriaDTO {
  id: number
  nombre: string
  descripcion: string
  categoria: CategoriaConfiteria
  precio: number
  tono: number
  imagen?: string
  destacado: boolean
  disponible: boolean
}

export interface ItemVentaConfiteria {
  productoId: number
  nombre: string
  cantidad: number
  precioUnitario: number
  subtotal: number
}

export interface VentaConfiteriaDTO {
  id: string
  sedeId: number | null
  nombreCliente: string
  items: ItemVentaConfiteria[]
  total: number
  creadoEn: string
}

export interface UsuarioPublicoDTO {
  id: string
  nombre: string
  correo: string
  rol: 'cliente' | 'admin'
  creadoEn: string
}

export interface CancelacionDTO {
  id: string
  boletoId: string
  funcionId: string
  asiento: string
  nombreCliente: string
  motivo: string
  canceladoEn: string
}

export function hashPassword(clave: string): string {
  const salt = 'lumiere-v1-salt'
  return crypto.scryptSync(clave, salt, 32).toString('hex')
}

export const SEDES_SEED: Omit<SedeDTO, 'id'>[] = [
  {
    nombre: 'Lumiere Centro',
    ciudad: 'Lima',
    direccion: 'Av. Nicolás de Piérola 1020, Cercado de Lima',
    salas: 8,
    formatos: ['2D', '3D'],
  },
  {
    nombre: 'Lumiere Norte',
    ciudad: 'Lima',
    direccion: 'Av. Alfredo Mendiola 3698, Los Olivos',
    salas: 10,
    formatos: ['2D', '3D'],
  },
  {
    nombre: 'Lumiere Sur',
    ciudad: 'Lima',
    direccion: 'Av. Los Héroes 850, San Juan de Miraflores',
    salas: 6,
    formatos: ['2D'],
  },
  {
    nombre: 'Lumiere Este',
    ciudad: 'Lima',
    direccion: 'Av. Javier Prado Este 6200, La Molina',
    salas: 9,
    formatos: ['2D', '3D'],
  },
]

function fechaEnDias(dias: number): string {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  const anio = d.getFullYear()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export const PELICULAS_SEED: Omit<PeliculaDTO, 'id'>[] = [
  {
    titulo: 'El Último Faro',
    sinopsis:
      'Una guardiana descubre que la luz del faro abandonado guía algo más que barcos en las noches sin luna.',
    generos: ['Drama', 'Misterio'],
    duracionMin: 128,
    clasificacion: 'M14',
    tono: 32,
    estado: 'cartelera',
    esEstreno: false,
    formatos: ['2D'],
    director: 'Lucía Benavides',
    reparto: ['Mariana Ríos', 'Tomás Herrera', 'Elena Quispe'],
  },
  {
    titulo: 'Ciudad de Neón',
    sinopsis: 'Un mensajero nocturno carga un paquete que media ciudad quiere y la otra mitad teme.',
    generos: ['Acción', 'Ciencia ficción'],
    duracionMin: 112,
    clasificacion: 'M14',
    tono: 285,
    estado: 'cartelera',
    esEstreno: true,
    formatos: ['2D', '3D'],
    director: 'Andrés Kato',
    reparto: ['Diego Salcedo', 'Valeria Montes', 'Iván Prado'],
  },
  {
    titulo: 'La Ruta del Colibrí',
    sinopsis:
      'Tres hermanos cruzan los Andes en una camioneta prestada para cumplir el último deseo de su abuela.',
    generos: ['Aventura', 'Familiar'],
    duracionMin: 98,
    clasificacion: 'APT',
    tono: 150,
    estado: 'cartelera',
    esEstreno: false,
    formatos: ['2D'],
    director: 'Rosa Huamán',
    reparto: ['Camila Torres', 'Mateo Villa', 'Julia Ccori'],
  },
  {
    titulo: 'Noche de Sombras',
    sinopsis: 'Una mudanza a una casa heredada despierta lo que la familia prometió no volver a nombrar.',
    generos: ['Terror'],
    duracionMin: 104,
    clasificacion: 'M18',
    tono: 355,
    estado: 'cartelera',
    esEstreno: true,
    formatos: ['2D'],
    director: 'Gabriel Ortiz',
    reparto: ['Sofía Llanos', 'Rodrigo Paz', 'Ana Céspedes'],
  },
  {
    titulo: 'Amor en Tiempos de Lluvia',
    sinopsis: 'Dos desconocidos comparten paraguas, y después, una ciudad entera que no deja de llover.',
    generos: ['Romance', 'Comedia'],
    duracionMin: 106,
    clasificacion: 'APT',
    tono: 200,
    estado: 'cartelera',
    esEstreno: false,
    formatos: ['2D'],
    director: 'Paula Medina',
    reparto: ['Joaquín Ruiz', 'Daniela Ferré', 'Bruno Cáceres'],
  },
  {
    titulo: 'Horizonte Rojo',
    sinopsis: 'La primera tripulación en llegar a Marte encuentra que alguien ya dejó las luces encendidas.',
    generos: ['Ciencia ficción', 'Suspenso'],
    duracionMin: 141,
    clasificacion: 'M14',
    tono: 12,
    estado: 'cartelera',
    esEstreno: true,
    formatos: ['2D', '3D'],
    director: 'Martín Aguirre',
    reparto: ['Carla Vidal', 'Hugo Salas', 'Nadia Rey'],
  },
  {
    titulo: 'Los Guardianes del Bosque',
    sinopsis:
      'Una niña y un zorro parlante deben proteger el último bosque antes de que caiga la primera nevada.',
    generos: ['Animación', 'Familiar'],
    duracionMin: 92,
    clasificacion: 'APT',
    tono: 120,
    estado: 'preventa',
    esEstreno: false,
    formatos: ['2D', '3D'],
    fechaEstreno: fechaEnDias(4),
    director: 'Inés Calderón',
    reparto: ['Lía Romero', 'Pedro Gálvez', 'Marta Soto'],
  },
  {
    titulo: 'Código Rubí',
    sinopsis: 'Un ladrón retirado acepta un último golpe que resulta ser una trampa hecha a su medida.',
    generos: ['Thriller'],
    duracionMin: 119,
    clasificacion: 'M14',
    tono: 330,
    estado: 'proximamente',
    esEstreno: false,
    formatos: ['2D'],
    fechaEstreno: fechaEnDias(14),
    director: 'Fernando Lozano',
    reparto: ['Raúl Montero', 'Irene Bustos', 'César Luna'],
  },
  {
    titulo: 'Ecos del Desierto',
    sinopsis: 'Una expedición sigue un mapa que ningún archivo reconoce hasta el último oasis del mundo.',
    generos: ['Aventura', 'Drama'],
    duracionMin: 133,
    clasificacion: 'M14',
    tono: 45,
    estado: 'proximamente',
    esEstreno: false,
    formatos: ['2D', '3D'],
    fechaEstreno: fechaEnDias(21),
    director: 'Clara Espinoza',
    reparto: ['Óscar Delgado', 'Pilar Navarro', 'Samuel Ibáñez'],
  },
]

export const CONFITERIA_SEED: Omit<ProductoConfiteriaDTO, 'id'>[] = [
  {
    nombre: 'Combo Lumiere Dorado',
    descripcion: 'Canchita gigante mixta (salada + dulce) + 2 bebidas grandes + nachos con queso cheddar.',
    categoria: 'combos',
    precio: 42.9,
    tono: 38,
    destacado: true,
    disponible: true,
  },
  {
    nombre: 'Combo Pareja Estelar',
    descripcion: 'Canchita grande salada o dulce + 2 bebidas medianas + 1 chocolate artesanal.',
    categoria: 'combos',
    precio: 34.5,
    tono: 24,
    destacado: true,
    disponible: true,
  },
  {
    nombre: 'Combo Personal Clásico',
    descripcion: 'Canchita mediana recién hecha + 1 bebida mediana a elección.',
    categoria: 'combos',
    precio: 21.9,
    tono: 45,
    destacado: true,
    disponible: true,
  },
  {
    nombre: 'Combo Nachos & Dip',
    descripcion: 'Totopos crujientes con salsa de queso caliente, jalapeños + 1 bebida grande.',
    categoria: 'combos',
    precio: 26.5,
    tono: 15,
    destacado: true,
    disponible: true,
  },
  {
    nombre: 'Combo Mini Aventura',
    descripcion: 'Canchita chica + jugo de frutas natural + galletas de mantequilla.',
    categoria: 'combos',
    precio: 18.5,
    tono: 145,
    destacado: true,
    disponible: true,
  },
  {
    nombre: 'Canchita Gigante Mixta',
    descripcion: 'Mitad mantequilla tradicional y mitad caramelo dorado, ideal para compartir.',
    categoria: 'canchita',
    precio: 22.0,
    tono: 42,
    destacado: false,
    disponible: true,
  },
  {
    nombre: 'Canchita Grande Salada',
    descripcion: 'Maíz reventado al instante con mantequilla clarificada y toque de sal de mar.',
    categoria: 'canchita',
    precio: 17.5,
    tono: 48,
    destacado: false,
    disponible: true,
  },
  {
    nombre: 'Canchita Grande Dulce',
    descripcion: 'Bañada en caramelo crujiente preparado en nuestra cocina.',
    categoria: 'canchita',
    precio: 18.5,
    tono: 30,
    destacado: false,
    disponible: true,
  },
  {
    nombre: 'Gaseosa Grande (32 oz)',
    descripcion: 'Cola, naranja, lima-limón o chicha morada bien helada.',
    categoria: 'bebidas',
    precio: 11.5,
    tono: 210,
    destacado: false,
    disponible: true,
  },
  {
    nombre: 'Limonada Frozen de Maracuyá',
    descripcion: 'Granizado refrescante de limón y maracuyá natural.',
    categoria: 'bebidas',
    precio: 13.0,
    tono: 52,
    destacado: true,
    disponible: true,
  },
  {
    nombre: 'Agua Mineral Sin Gas',
    descripcion: 'Botella de 625 ml bien fría.',
    categoria: 'bebidas',
    precio: 6.5,
    tono: 195,
    destacado: false,
    disponible: true,
  },
  {
    nombre: 'Hot Dog Clásico Lumiere',
    descripcion: 'Pan brioche tibio, salchicha alemana y salsas a elección.',
    categoria: 'snacks',
    precio: 14.5,
    tono: 18,
    destacado: false,
    disponible: true,
  },
  {
    nombre: 'Nachos Supremos',
    descripcion: 'Porción generosa con queso cheddar tibio y salsa pico de gallo.',
    categoria: 'snacks',
    precio: 16.5,
    tono: 28,
    destacado: false,
    disponible: true,
  },
  {
    nombre: 'Trufas de Chocolate 70%',
    descripcion: 'Caja de 6 trufas de cacao peruano para acompañar la función.',
    categoria: 'snacks',
    precio: 12.9,
    tono: 10,
    destacado: false,
    disponible: true,
  },
]

const HORAS_BASE = ['13:30', '16:15', '19:00', '21:30']

export function generarFuncionesSeed(
  peliculas: PeliculaDTO[],
  sedes: SedeDTO[]
): Omit<FuncionDTO, 'id'>[] {
  const lista: Omit<FuncionDTO, 'id'>[] = []

  for (const sede of sedes) {
    for (const pelicula of peliculas) {
      if (pelicula.estado === 'proximamente') continue

      const formatosComunes = pelicula.formatos.filter((f) => sede.formatos.includes(f))
      const dias = pelicula.estado === 'preventa' ? [4, 5, 6] : [0, 1, 2]

      for (const offset of dias) {
        const fecha = fechaEnDias(offset)
        for (const formato of formatosComunes) {
          const idiomas: Idioma[] =
            pelicula.clasificacion === 'APT' ? ['Doblada'] : ['Doblada', 'Subtitulada']

          idiomas.forEach((idioma, idxIdioma) => {
            const horas =
              idxIdioma === 0 ? [HORAS_BASE[0], HORAS_BASE[2]] : [HORAS_BASE[1], HORAS_BASE[3]]
            for (const hora of horas) {
              const numeroSala = ((pelicula.id + idxIdioma) % sede.salas) + 1
              const precio = formato === '3D' ? 28.0 : 21.0
              lista.push({
                peliculaId: pelicula.id,
                sedeId: sede.id,
                sala: `Sala ${numeroSala}`,
                fecha,
                hora,
                idioma,
                formato,
                precio,
              })
            }
          })
        }
      }
    }
  }

  return lista
}

export const USUARIOS_SEED = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    nombre: 'Administrador Lumiere',
    correo: 'admin@lumiere.pe',
    passwordHash: hashPassword('lumiere123'),
    rol: 'admin' as const,
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    nombre: 'Ana García',
    correo: 'cliente@lumiere.pe',
    passwordHash: hashPassword('lumiere123'),
    rol: 'cliente' as const,
  },
]

