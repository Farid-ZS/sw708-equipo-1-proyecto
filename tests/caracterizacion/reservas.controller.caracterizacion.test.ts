/**
 * Pruebas de caracterización — reservas.controller.ts (Lab 14, Paso 02).
 *
 * Fijan el comportamiento ACTUAL de `traducirPeticion` (vía `ejecutar`),
 * `ReservasController.ejecutar`, `ReservasController.reservar` y `exigirJson`
 * antes de refactorizar el controlador (issue #70, ítem 8 de docs/deuda.md).
 *
 * Reglas de estas pruebas:
 * - Describen lo que el código HACE hoy, no lo que debería hacer. Si algo
 *   parece raro, se fija igual y se anota como "Hallazgo".
 * - Sin servidor ni base de datos: se usa el caso de uso real del dominio con
 *   repositorios falsos en memoria, y dobles mínimos de `req`/`res` de Express.
 * - `randomUUID` y `Date` se congelan para que la salida sea determinista.
 *
 * Los valores esperados se obtuvieron dejando fallar primero cada aserción
 * (ver tests/caracterizacion/README.md).
 */
import { describe, test, beforeEach, afterEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {
  ReservasController,
  exigirJson,
} from '../../lumiereApp/backend/packages/reservas/src/presentation/reservas.controller.ts'
import {
  ReservarBoletoUseCase,
  AsientoOcupadoError,
  ServicioNoDisponibleError,
  type Boleto,
  type BoletoRepository,
} from '../../lumiereApp/backend/packages/reservas/src/domain/cinema.ts'

const UUID_FIJO = '00000000-0000-4000-8000-000000000001'
const AHORA_FIJO = Date.UTC(2026, 11, 9, 12, 0, 0) // 2026-12-09T12:00:00.000Z
const AHORA_ISO = '2026-12-09T12:00:00.000Z'

const CUERPO_VALIDO = { funcion_id: 'F1', asiento: 'A1', nombre_cliente: 'Ana' }

// ---------- dobles ----------

class RepoEnMemoria implements BoletoRepository {
  guardados: Boleto[] = []
  async guardar(boleto: Boleto): Promise<void> {
    this.guardados.push(boleto)
  }
  async buscarPorAsiento(): Promise<Boleto | null> {
    return null
  }
}

function repoQueLanza(error: Error): BoletoRepository {
  return {
    async guardar() {
      throw error
    },
    async buscarPorAsiento() {
      return null
    },
  }
}

function controlador(repo: BoletoRepository = new RepoEnMemoria()): ReservasController {
  return new ReservasController(new ReservarBoletoUseCase(repo))
}

function errorEsperado(status: number, codigo: string, error: string) {
  return { status, codigo, error }
}

const datosInvalidos = (mensaje: string) => errorEsperado(400, 'DATOS_INVALIDOS', mensaje)

/** Doble mínimo de `Response` de Express que registra las llamadas. */
function resFalsa() {
  const llamadas: Array<[string, ...unknown[]]> = []
  const res = {
    llamadas,
    setHeader(nombre: string, valor: string) {
      llamadas.push(['setHeader', nombre, valor])
      return res
    },
    status(codigo: number) {
      llamadas.push(['status', codigo])
      return res
    },
    json(cuerpo: unknown) {
      llamadas.push(['json', cuerpo])
      return res
    },
  }
  return res
}

// ---------- reloj e id deterministas ----------

beforeEach(() => {
  mock.method(crypto, 'randomUUID', () => UUID_FIJO)
  mock.timers.enable({ apis: ['Date'], now: AHORA_FIJO })
})

afterEach(() => {
  mock.timers.reset()
  mock.restoreAll()
})

// ---------- traducirPeticion (a través de ejecutar) ----------

describe('traducirPeticion: forma del cuerpo', () => {
  for (const [caso, cuerpo] of [
    ['null', null],
    ['undefined', undefined],
    ['array vacío', []],
    ['texto', 'hola'],
    ['número', 42],
  ] as const) {
    test(`cuerpo ${caso} → 400 "El cuerpo debe ser un objeto JSON"`, async () => {
      assert.deepEqual(
        await controlador().ejecutar(cuerpo),
        datosInvalidos('El cuerpo debe ser un objeto JSON')
      )
    })
  }

  test('campos desconocidos → 400 y los lista en orden, separados por coma', async () => {
    assert.deepEqual(
      await controlador().ejecutar({ ...CUERPO_VALIDO, x: 1, y: 2 }),
      datosInvalidos('Campos no permitidos: x, y')
    )
  })

  test('hallazgo: los campos desconocidos se revisan ANTES que los faltantes', async () => {
    assert.deepEqual(
      await controlador().ejecutar({ otro: 'z' }),
      datosInvalidos('Campos no permitidos: otro')
    )
  })

  test('objeto vacío → 400 "Faltan datos obligatorios"', async () => {
    assert.deepEqual(await controlador().ejecutar({}), datosInvalidos('Faltan datos obligatorios'))
  })

  test('falta nombre_cliente → 400 "Faltan datos obligatorios"', async () => {
    assert.deepEqual(
      await controlador().ejecutar({ funcion_id: 'F1', asiento: 'A1' }),
      datosInvalidos('Faltan datos obligatorios')
    )
  })

  test('campo en null → 400 "Faltan datos obligatorios"', async () => {
    assert.deepEqual(
      await controlador().ejecutar({ ...CUERPO_VALIDO, asiento: null }),
      datosInvalidos('Faltan datos obligatorios')
    )
  })

  test('campo no string → 400 "El campo <campo> debe ser texto"', async () => {
    assert.deepEqual(
      await controlador().ejecutar({ ...CUERPO_VALIDO, funcion_id: 7 }),
      datosInvalidos('El campo funcion_id debe ser texto')
    )
  })

  test('hallazgo: se valida campo por campo en orden funcion_id, asiento, nombre_cliente', async () => {
    // funcion_id no-string gana aunque falten los otros dos campos.
    assert.deepEqual(
      await controlador().ejecutar({ funcion_id: 7 }),
      datosInvalidos('El campo funcion_id debe ser texto')
    )
    // asiento faltante gana sobre nombre_cliente no-string.
    assert.deepEqual(
      await controlador().ejecutar({ funcion_id: 'F1', nombre_cliente: 5 }),
      datosInvalidos('Faltan datos obligatorios')
    )
  })
})

describe('traducirPeticion: asiento', () => {
  for (const asiento of ['AA1', 'A123', '1A', 'A', 'A-1']) {
    test(`asiento "${asiento}" → 400 por patrón`, async () => {
      assert.deepEqual(
        await controlador().ejecutar({ ...CUERPO_VALIDO, asiento }),
        datosInvalidos('El asiento debe ser una letra seguida de un número (ej. A12)')
      )
    })
  }

  test('asiento vacío o solo espacios: el controlador lo deja pasar y el dominio responde 400', async () => {
    const repo = new RepoEnMemoria()
    assert.deepEqual(
      await controlador(repo).ejecutar({ ...CUERPO_VALIDO, asiento: '   ' }),
      datosInvalidos('Faltan datos obligatorios')
    )
    assert.equal(repo.guardados.length, 0)
  })

  test('asiento con espacios y minúscula → se recorta y se pasa a mayúsculas', async () => {
    const resultado = await controlador().ejecutar({ ...CUERPO_VALIDO, asiento: ' b7 ' })
    assert.equal(resultado.status, 201)
    assert.equal(resultado.data?.asiento, 'B7')
  })
})

describe('traducirPeticion: nombre_cliente', () => {
  test('121 caracteres → 400 "no puede superar 120 caracteres"', async () => {
    assert.deepEqual(
      await controlador().ejecutar({ ...CUERPO_VALIDO, nombre_cliente: 'x'.repeat(121) }),
      datosInvalidos('El nombre_cliente no puede superar 120 caracteres')
    )
  })

  test('hallazgo: el largo se mide después de recortar (120 + espacios → 201)', async () => {
    const nombre = `  ${'x'.repeat(120)}  `
    const resultado = await controlador().ejecutar({ ...CUERPO_VALIDO, nombre_cliente: nombre })
    assert.equal(resultado.status, 201)
    assert.equal(resultado.data?.nombre_cliente, 'x'.repeat(120))
  })

  test('solo espacios: pasa el controlador y el dominio responde 400', async () => {
    assert.deepEqual(
      await controlador().ejecutar({ ...CUERPO_VALIDO, nombre_cliente: '   ' }),
      datosInvalidos('Faltan datos obligatorios')
    )
  })

  test('funcion_id vacío: pasa el controlador y el dominio responde 400', async () => {
    assert.deepEqual(
      await controlador().ejecutar({ ...CUERPO_VALIDO, funcion_id: '' }),
      datosInvalidos('Faltan datos obligatorios')
    )
  })
})

// ---------- ReservasController.ejecutar ----------

describe('ReservasController.ejecutar', () => {
  test('cuerpo válido → 201 con el DTO de reserva y fecha ISO; valores recortados', async () => {
    const repo = new RepoEnMemoria()
    const resultado = await controlador(repo).ejecutar({
      funcion_id: ' F1 ',
      asiento: ' b7 ',
      nombre_cliente: ' Ana ',
    })
    assert.deepEqual(resultado, {
      status: 201,
      data: {
        id: UUID_FIJO,
        funcion_id: 'F1',
        asiento: 'B7',
        nombre_cliente: 'Ana',
        reservado_en: AHORA_ISO,
      },
    })
    assert.equal(repo.guardados.length, 1)
  })

  test('el repositorio lanza AsientoOcupadoError → 409 ASIENTO_OCUPADO con su mensaje', async () => {
    assert.deepEqual(
      await controlador(repoQueLanza(new AsientoOcupadoError())).ejecutar(CUERPO_VALIDO),
      errorEsperado(409, 'ASIENTO_OCUPADO', 'El asiento ya está ocupado')
    )
  })

  test('el repositorio lanza ServicioNoDisponibleError → 503 SERVICIO_NO_DISPONIBLE', async () => {
    assert.deepEqual(
      await controlador(repoQueLanza(new ServicioNoDisponibleError())).ejecutar(CUERPO_VALIDO),
      errorEsperado(
        503,
        'SERVICIO_NO_DISPONIBLE',
        'El servicio de reservas no está disponible. Intenta de nuevo en unos segundos'
      )
    )
  })

  test('error inesperado → 500 ERROR_INTERNO genérico y lo registra con console.error', async () => {
    const consola = mock.method(console, 'error', () => {})
    const fallo = new Error('conexión rota: password=secreto')
    assert.deepEqual(
      await controlador(repoQueLanza(fallo)).ejecutar(CUERPO_VALIDO),
      errorEsperado(500, 'ERROR_INTERNO', 'Error interno del servidor')
    )
    assert.equal(consola.mock.callCount(), 1)
    assert.deepEqual(consola.mock.calls[0].arguments, ['Error no esperado en reserva:', fallo])
  })
})

// ---------- ReservasController.reservar (manejador Express) ----------

describe('ReservasController.reservar', () => {
  test('201 → pone Location, luego status y responde el resultado como JSON', async () => {
    const res = resFalsa()
    await controlador().reservar({ body: CUERPO_VALIDO } as any, res as any)
    assert.deepEqual(res.llamadas, [
      ['setHeader', 'Location', `/api/reservas/${UUID_FIJO}`],
      ['status', 201],
      [
        'json',
        {
          status: 201,
          data: {
            id: UUID_FIJO,
            funcion_id: 'F1',
            asiento: 'A1',
            nombre_cliente: 'Ana',
            reservado_en: AHORA_ISO,
          },
        },
      ],
    ])
  })

  test('error → no pone Location; status del resultado y el error como JSON', async () => {
    const res = resFalsa()
    await controlador().reservar({ body: null } as any, res as any)
    assert.deepEqual(res.llamadas, [
      ['status', 400],
      ['json', datosInvalidos('El cuerpo debe ser un objeto JSON')],
    ])
  })
})

// ---------- exigirJson (middleware de la misma ruta) ----------

describe('exigirJson', () => {
  test('Content-Type JSON → llama a next() y no responde', () => {
    const res = resFalsa()
    const next = mock.fn()
    const req = { is: mock.fn(() => 'application/json') }
    exigirJson(req as any, res as any, next)
    assert.equal(next.mock.callCount(), 1)
    assert.deepEqual(res.llamadas, [])
    assert.deepEqual(req.is.mock.calls[0].arguments, ['application/json'])
  })

  test('otro Content-Type → 415 SOLICITUD_MALFORMADA y no llama a next()', () => {
    const res = resFalsa()
    const next = mock.fn()
    exigirJson({ is: () => false } as any, res as any, next)
    assert.equal(next.mock.callCount(), 0)
    assert.deepEqual(res.llamadas, [
      ['status', 415],
      [
        'json',
        errorEsperado(
          415,
          'SOLICITUD_MALFORMADA',
          'Content-Type no soportado. Se requiere application/json'
        ),
      ],
    ])
  })
})

// ---------- casos borde (Paso 03) ----------

describe('casos borde: límites de asiento, tipos y errores no estándar', () => {
  for (const [etiqueta, asiento, esperado] of [
    ['un dígito cero (A0)', 'A0', 'A0'],
    ['dos dígitos cero (A00)', 'A00', 'A00'],
    ['límite superior Z99', 'Z99', 'Z99'],
    ['minúscula z0', 'z0', 'Z0'],
  ] as const) {
    test(`asiento válido límite ${etiqueta} → 201 con "${esperado}"`, async () => {
      const resultado = await controlador().ejecutar({ ...CUERPO_VALIDO, asiento })
      assert.equal(resultado.status, 201)
      assert.equal(resultado.data?.asiento, esperado)
    })
  }

  for (const [etiqueta, asiento] of [
    ['asiento con espacio intermedio ("A 1")', 'A 1'],
    ['asiento con letra ñ ("Ñ1")', 'Ñ1'],
  ] as const) {
    test(`${etiqueta} → 400 por patrón`, async () => {
      assert.deepEqual(
        await controlador().ejecutar({ ...CUERPO_VALIDO, asiento }),
        datosInvalidos('El asiento debe ser una letra seguida de un número (ej. A12)')
      )
    })
  }

  test('asiento con salto de línea ("A1\\n") → .trim() lo limpia y responde 201', async () => {
    const resultado = await controlador().ejecutar({ ...CUERPO_VALIDO, asiento: 'A1\n' })
    assert.equal(resultado.status, 201)
    assert.equal(resultado.data?.asiento, 'A1')
  })

  test('nombre_cliente de exactamente 120 caracteres sin espacios → 201', async () => {
    const exacto120 = 'a'.repeat(120)
    const resultado = await controlador().ejecutar({ ...CUERPO_VALIDO, nombre_cliente: exacto120 })
    assert.equal(resultado.status, 201)
    assert.equal(resultado.data?.nombre_cliente, exacto120)
  })

  test('nombre_cliente con 60 emojis (length UTF-16 = 120) → 201; 61 emojis (length = 122) → 400', async () => {
    const ok = await controlador().ejecutar({ ...CUERPO_VALIDO, nombre_cliente: '😀'.repeat(60) })
    assert.equal(ok.status, 201)

    const excedido = await controlador().ejecutar({
      ...CUERPO_VALIDO,
      nombre_cliente: '😀'.repeat(61),
    })
    assert.deepEqual(
      excedido,
      datosInvalidos('El nombre_cliente no puede superar 120 caracteres')
    )
  })

  test('cuerpo como instancia de Date (typeof === "object") → trata como objeto sin campos', async () => {
    assert.deepEqual(
      await controlador().ejecutar(new Date()),
      datosInvalidos('Faltan datos obligatorios')
    )
  })

  test('valores booleanos en campos → 400 "debe ser texto"', async () => {
    assert.deepEqual(
      await controlador().ejecutar({ ...CUERPO_VALIDO, asiento: true }),
      datosInvalidos('El campo asiento debe ser texto')
    )
  })

  test('repositorio rechaza con valor primitivo (no Error) → 500 ERROR_INTERNO', async () => {
    const consola = mock.method(console, 'error', () => {})
    const repoPrimitivo: BoletoRepository = {
      async guardar() {
        throw 'fallo crudo en string'
      },
      async buscarPorAsiento() {
        return null
      },
    }
    assert.deepEqual(
      await controlador(repoPrimitivo).ejecutar(CUERPO_VALIDO),
      errorEsperado(500, 'ERROR_INTERNO', 'Error interno del servidor')
    )
    assert.equal(consola.mock.callCount(), 1)
  })
})