import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ReservasController } from '../../lumiereApp/backend/packages/reservas/src/presentation/reservas.controller.ts'
import { ReservarBoletoUseCase, type Boleto, type BoletoRepository } from '../../lumiereApp/backend/packages/reservas/src/domain/cinema.ts'

class RepoEnMemoria implements BoletoRepository {
  guardados: Boleto[] = []
  async guardar(boleto: Boleto): Promise<void> { this.guardados.push(boleto) }
  async buscarPorAsiento(): Promise<Boleto | null> { return null }
}

const valido = { funcion_id: 'F1', asiento: 'A1', nombre_cliente: 'Ana' }
const invalido = (error: string) => ({ status: 400, codigo: 'DATOS_INVALIDOS', error })
const errorAsiento = 'El asiento debe ser una letra seguida de un número (ej. A12)'
const errorNombre = 'El nombre_cliente no puede superar 120 caracteres'

function crearControlador(repo = new RepoEnMemoria()) {
  return new ReservasController(new ReservarBoletoUseCase(repo))
}

test('los extremos A0 y z99 se aceptan y la fila se normaliza', async () => {
  const repo = new RepoEnMemoria()
  const controlador = crearControlador(repo)
  const resultados = await Promise.all(
    ['A0', 'z99'].map((asiento) => controlador.ejecutar({ ...valido, asiento }))
  )
  assert.deepEqual(resultados.map((resultado) => resultado.status), [201, 201])
  assert.deepEqual(resultados.map((resultado) => resultado.data?.asiento), ['A0', 'Z99'])
  assert.equal(repo.guardados.length, 2)
})

test('una fila Unicode se rechaza aunque sea una letra', async () => {
  assert.deepEqual(await crearControlador().ejecutar({ ...valido, asiento: 'ñ1' }), invalido(errorAsiento))
})

test('el límite del nombre cuenta unidades UTF-16 para caracteres fuera del plano básico', async () => {
  const controlador = crearControlador()
  const aceptado = await controlador.ejecutar({ ...valido, nombre_cliente: '😀'.repeat(60) })
  assert.equal(aceptado.status, 201)
  assert.equal(aceptado.data?.nombre_cliente, '😀'.repeat(60))
  assert.deepEqual(
    await controlador.ejecutar({ ...valido, nombre_cliente: '😀'.repeat(61) }),
    invalido(errorNombre)
  )
})

test('el formato del asiento precede al largo del nombre, pero un asiento vacío llega después de ese límite', async () => {
  const controlador = crearControlador()
  const nombre_cliente = 'x'.repeat(121)
  assert.deepEqual(await controlador.ejecutar({ ...valido, asiento: 'A-', nombre_cliente }), invalido(errorAsiento))
  assert.deepEqual(await controlador.ejecutar({ ...valido, asiento: ' ', nombre_cliente }), invalido(errorNombre))
})
