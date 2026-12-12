# Pruebas de caracterización — `reservas.controller.ts`

Lab 14, Paso 02 (Integrante 2). Estas pruebas fijan el comportamiento **actual** del controlador de reservas antes de refactorizarlo (issue #70, ítem 8 de `docs/deuda.md`). Si una prueba falla después de un cambio, el comportamiento observable cambió.

| Qué | Dónde |
|---|---|
| Código bajo prueba | `lumiereApp/backend/packages/reservas/src/presentation/reservas.controller.ts`, según `develop` @ `1993168` |
| Funciones del ítem | `traducirPeticion` (privada; se prueba a través de `ejecutar`), `ReservasController.ejecutar`, `ReservasController.reservar` |
| También se cubre | `exigirJson`, `traducirRespuesta`, `esError` y los helpers de error, que están en el mismo archivo |
| Pruebas | [`reservas.controller.caracterizacion.test.ts`](reservas.controller.caracterizacion.test.ts): 31 pruebas en 6 grupos |
| Cobertura | [`cobertura.txt`](cobertura.txt): **100 % de líneas, 100 % de ramas y 100 % de funciones** |

## Cómo se ejecuta

Desde la raíz del repo. No hace falta levantar servidor, base de datos ni instalar nada.

```bash
node --test --experimental-strip-types --no-warnings \
  --experimental-test-coverage \
  --test-coverage-include='lumiereApp/backend/packages/reservas/src/presentation/reservas.controller.ts' \
  --test-coverage-lines=100 --test-coverage-branches=100 --test-coverage-functions=100 \
  --test-reporter=spec \
  tests/caracterizacion/*.test.ts
```

Con los umbrales `--test-coverage-*=100`, el comando **termina con error** si la cobertura de líneas, ramas o funciones baja del 100 %.

### Por qué no se usa `pytest` / `pytest-cov`

La guía del laboratorio está escrita para Python. Lumiere es TypeScript y en `develop` no hay archivos `.py` (ver `docs/deuda.md`). Se usa el equivalente que ya trae Node 22, sin instalar dependencias:

| Guía (Python) | Aquí (Node 22) |
|---|---|
| `pip install pytest-cov` | No hace falta: la cobertura viene en `node:test` (`--experimental-test-coverage`) |
| `tests/caracterizacion/test_*_caracterizacion.py` | `tests/caracterizacion/*.caracterizacion.test.ts` |
| `--cov=src` | `--test-coverage-include=<archivo del ítem>` |
| `--cov-branch` | La cobertura de ramas sale siempre (columna `branch %`) |
| `--cov-report=term-missing` | Columna `uncovered lines` del reporte |

## Cómo se aisló la función (sin costuras)

**No se cambió ninguna línea del código productivo** y no hizo falta abrir costuras: `ejecutar(cuerpo)` ya está separado de Express, y el controlador recibe el caso de uso por constructor.

- **Caso de uso:** se usa `ReservarBoletoUseCase` del dominio real, con repositorios falsos en memoria (uno que guarda y otros que lanzan `AsientoOcupadoError`, `ServicioNoDisponibleError` o `Error`).
- **Express:** `req` y `res` son dobles mínimos que registran el orden de `setHeader`, `status` y `json`.
- **Valores no deterministas:** `crypto.randomUUID` y `Date` se congelan con `mock.method` y `mock.timers`.
- **Consola:** `console.error` se reemplaza con un mock para comprobar el registro del caso 500.

## Cómo se obtuvieron los valores esperados

1. Se escribió un sondeo con 16 entradas base, todas con la aserción `assert.deepEqual(resultado, { leer: 'salida real' })`, que falla a propósito.
2. Se ejecutó y se leyó el bloque `actual:` de cada fallo. Por ejemplo:
   ```text
   not ok 9 - asiento vacio
       status: 400
       codigo: 'DATOS_INVALIDOS'
       error: 'Faltan datos obligatorios'
   ```
3. Se copiaron esas salidas tal cual como valores esperados y se agregaron casos hasta cubrir todas las líneas y ramas.
4. Para comprobar que las pruebas detectan cambios, se aplicaron 3 cambios artificiales al controlador y luego se revirtieron con `git checkout`:

   | Cambio artificial | Resultado |
   |---|---|
   | `MAX_NOMBRE_CLIENTE = 121` | 1 prueba en rojo |
   | Quitar `.toUpperCase()` del asiento | 2 pruebas en rojo |
   | Cambiar la cabecera `Location` por `location` | 1 prueba en rojo |

## Hallazgos fijados tal como están

No son necesariamente errores. Se dejan registrados para que el refactor los conserve o los cambie de forma explícita:

- Los **campos desconocidos se revisan antes que los faltantes**: `{ otro: 'z' }` responde "Campos no permitidos", no "Faltan datos".
- La validación va **campo por campo** en el orden `funcion_id` → `asiento` → `nombre_cliente`, y se detiene en el primer error.
- El **largo de `nombre_cliente` se mide después de `trim()`**: 120 caracteres con espacios alrededor se aceptan.
- Un **asiento, nombre o `funcion_id` vacío (o solo espacios) pasa el controlador** y lo rechaza el dominio con "Faltan datos obligatorios".
- En el caso 500, el mensaje del error original **no llega al cliente**, pero sí se escribe completo en `console.error`.
- `reservar` llama a `setHeader('Location')` **antes** de `status()`, y solo cuando hay `data`.

