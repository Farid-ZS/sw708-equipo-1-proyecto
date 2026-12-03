# Bitácora de uso de IA — Laboratorio 13

## 1. Contexto y objetivo

En el Laboratorio 13 de SW708 revisamos el inventario de deuda técnica de Cines Lumiere, Equipo 1. Esta bitácora corresponde a Carlos Daniel Chávez Oliva, integrante 4, y a la revisión realizada el 2 de diciembre de 2026 con Codex como asistente de IA.

El objetivo fue agrupar las advertencias del análisis estático, contrastar sus propuestas con el código y las evidencias del equipo, y distinguir los candidatos de deuda de los avisos de menor prioridad. La revisión tomó como referencia `develop` en `a884f6397bb362cb083b76ae44db31fb7418e296`.

El proyecto utiliza TypeScript, Node.js y Express. Por ello, el equipo utilizó Oxlint y dependency-cruiser en lugar de las herramientas Python indicadas en la guía. Consultamos el [reporte de Oxlint](deuda/analisis/oxlint.json), el [informe de acoplamiento](acoplamiento/2026-11-28.md), el [método de medición](deuda/analisis/metodo.md), los [puntos calientes](deuda/puntos-calientes.csv) y la [matriz de deuda](deuda.md).

## 2. Consultas realizadas y alcance

### Paso 01. Análisis estático

Se entregó a Codex el JSON completo de Oxlint y se solicitó agrupar los diagnósticos, contar las reglas y revisar ejemplos en el código. El reporte fue generado por el integrante 1; no se alteró su salida ni su configuración.

### Paso 02. Reglas de arquitectura y métricas de acoplamiento

Se consultaron el informe del integrante 2, la configuración de dependency-cruiser y el workflow para identificar el alcance de las reglas y contrastar la comparación con la línea base reconstruida.

### Paso 03. Complejidad ciclomática

Se revisaron el método y las líneas por archivo del integrante 3. La medición versionada utiliza cantidad de líneas, no complejidad ciclomática; se conservó esa distinción al interpretar los resultados.

### Paso 04. Identificación de puntos calientes

Se consultó el CSV del integrante 3, que cruza cambios desde el 1 de septiembre con líneas por archivo. Se contrastaron sus primeros resultados con la matriz, sin recalcular ni reemplazar el aporte.

### Paso 05. Consolidación de deuda técnica

Se revisó la matriz del integrante 5 para relacionar los avisos React con su quinto ítem y distinguirlos de las deudas sustentadas en otras evidencias.

### Paso 06. Priorización de deuda técnica y revisión

Se examinó el orden por interés dividido entre costo y la propuesta de ejecutar el typecheck del backend en CI como primer pago. La revisión de integración debe comprobar también CI, aprobaciones y la disponibilidad de todos los entregables.

## 3. Resumen de las respuestas de la IA

La entrada fue el contenido completo de `docs/deuda/analisis/oxlint.json`: mensajes, reglas, severidades, rutas, líneas y metadatos. Oxlint registró 13 advertencias, 0 errores y 68 archivos analizados. Las categorías siguientes son una interpretación de la IA; los códigos, cantidades y ubicaciones proceden del reporte.

| Categoría | Regla | Cantidad | Archivos afectados | Interpretación técnica |
|---|---|---:|---|---|
| Mutación en pruebas | `unicorn(no-array-sort)` | 5 | `backend/src/tests/contrato-api.test.ts` | `sort` muta el arreglo; aquí se ordenan arreglos nuevos de claves para compararlos. |
| Esperas secuenciales | `eslint(no-await-in-loop)` | 5 | `backend/src/infrastructure/resiliencia.ts` (2), `backend/src/tests/resiliencia.test.ts` (2), `backend/packages/reservas/src/infrastructure/eventos.memoria.ts` (1) | La paralelización puede alterar reintentos, pruebas o entrega de eventos. |
| Render de React | `react(purity)` | 1 | `frontend/src/components/Footer/Footer.tsx` | La fecha depende del reloj durante el render; requiere evaluar su efecto real. |
| Estado y efectos React | `react(set-state-in-effect)` | 2 | `frontend/src/components/PeliculaCarousel/PeliculaCarousel.tsx`, `frontend/src/components/Acceso/Acceso.tsx` | Puede producir renders adicionales; el contexto de sincronización es relevante. |

Las rutas de la tabla son relativas a `lumiereApp/`. Las tres advertencias React son candidatos de revisión y sustentan el ítem 5 de la matriz, sin demostrar por sí mismas un fallo. Oxlint no reportó en esta salida advertencias de imports o variables sin utilizar, duplicación o complejidad ciclomática; no se añadieron categorías sin evidencia.

## 4. Revisión de las recomendaciones

Se contrastaron las ubicaciones con los archivos fuente y las configuraciones de [Oxlint](../.oxlintrc.json) y [dependency-cruiser](../.dependency-cruiser.cjs). La configuración de arquitectura valida dos restricciones del dominio en `src/`; el informe registra 0 violaciones, 11 módulos y 18 dependencias, pero el comando no cubre los paquetes de `lumiereApp/`. Esto limita la conclusión frente a la arquitectura hexagonal y a la adopción de TypeScript del [ADR-0004](adr/0004-adopcion-typescript-backend.md), junto con las decisiones de [estilo](adr/0001-eleccion-estilo-arquitectonico.md), [PostgreSQL](adr/0002-adopcion-de-Postgresql.md) y [concurrencia](adr/0003-bloqueo-pesimista-butacas.md).

El informe de acoplamiento reconstruye la línea base del 17 de octubre desde `4428422`; para `src/domain/puertos.ts` registra Ca=0, Ce=1 e inestabilidad de 0,25 a 1,00. La comparación no representa los workspaces actuales. El CSV sitúa `peliculas.mock.ts` primero (5 cambios, 160 líneas, producto 800) y el controlador de reservas segundo (3, 216, 648). Estos valores orientan la revisión, pero no prueban complejidad ciclomática alta.

La lectura del reporte y del código, los conteos y las decisiones de clasificación fueron realizados con asistencia de IA; no se atribuye una validación humana adicional al equipo. Los resultados automatizados previos son los registrados en las evidencias, no una aprobación de cada recomendación.

## 5. Sugerencias aceptadas

Se acepta como criterio de esta revisión conservar las tres advertencias React como candidatas para investigar, de acuerdo con la matriz, y revisar el comportamiento antes de cambiar los componentes. También se acepta no paralelizar mecánicamente los `await` y no interpretar el número de líneas como complejidad ciclomática.

La matriz contiene nueve ítems con ubicación, interés, costo y riesgo estimados; propone primero el typecheck del backend en CI. Las estimaciones son iniciales y la aceptación de cambios concretos queda pendiente de la revisión del equipo y del trabajo de la semana 14.

## 6. Sugerencias descartadas o matizadas

Las siguientes decisiones son el resultado de contrastar las propuestas de IA con el código, no eliminan entradas del reporte original.

| Hallazgo | Archivo y línea | Propuesta de IA | Decisión | Justificación técnica |
|---|---|---|---|---|
| Ordenamiento de claves | `lumiereApp/backend/src/tests/contrato-api.test.ts:60,63,93,101,122` | Sustituir `sort` por una alternativa inmutable. | Prioridad menor. | `Object.keys` crea un arreglo nuevo en cada caso; la mutación no modifica el objeto ni un arreglo compartido. El aviso describe una operación real, no un falso positivo demostrado. |
| Lectura y espera en reintentos | `lumiereApp/backend/src/infrastructure/resiliencia.ts:69,72` | Paralelizar con `Promise.all`. | Descartada. | Cada intento depende del fallo anterior y la espera separa reintentos; paralelizarlos cambiaría la política y la carga sobre la base. |
| Pruebas del circuito | `lumiereApp/backend/src/tests/resiliencia.test.ts:60,96` | Ejecutar las promesas en paralelo. | Descartada. | Las pruebas acumulan llamadas y comprueban el estado del circuito; el orden secuencial forma parte del escenario. |
| Publicación de eventos | `lumiereApp/backend/packages/reservas/src/infrastructure/eventos.memoria.ts:30` | Paralelizar los consumidores. | Matizada. | El bucle espera cada manejador y captura su error antes de continuar. Cambiar el orden o la concurrencia requiere validar el contrato de eventos y sus efectos. |
| Fecha en render | `lumiereApp/frontend/src/components/Footer/Footer.tsx:78` | Tratarlo como defecto confirmado. | Matizada; prioridad por validar. | El año depende del reloj, pero el reporte no demuestra un fallo visible ni una incompatibilidad de hidratación en este proyecto. |
| Estado en efectos | `lumiereApp/frontend/src/components/PeliculaCarousel/PeliculaCarousel.tsx:25`; `lumiereApp/frontend/src/components/Acceso/Acceso.tsx:31` | Eliminar ambos efectos. | Matizada; deuda candidata. | El carrusel consulta la API externa de Embla y se suscribe a eventos; Acceso reinicia la vista al abrir. Cualquier cambio debe preservar ambos comportamientos y evaluar renders. |

No se identificó un falso positivo comprobado. Las advertencias de ordenamiento son de menor prioridad por su contexto, y los avisos de espera reflejan construcciones presentes cuyo cambio automático sería inadecuado. No se descartó una regla completa sin revisar sus usos.

## 7. Límites y pendientes

No hay una medición ciclomática versionada en las evidencias revisadas: las líneas y el producto con frecuencia de cambio son aproximaciones distintas. Corresponde al integrante 3 completar o confirmar ese entregable si la guía exige dicha métrica. La línea base de acoplamiento fue reconstruida y la regla actual solo cubre `src/`.

Quedan pendientes la validación humana de los candidatos React, la comprobación de CI y de las revisiones del PR de cierre. En la semana 14 debe validarse la estimación y el alcance del primer ítem antes de pagar la deuda; este laboratorio no modifica código ni configuración.

No se dispone de transcripciones completas de las interacciones de IA de los demás integrantes. Sus aportes se consultaron a través de los archivos y commits existentes, sin atribuirles consultas no registradas.

## 8. Reflexión

La IA facilitó agrupar los diagnósticos y relacionarlos con la matriz, pero la severidad de una regla no sustituye la revisión del contexto. En particular, paralelizar reintentos o consumidores puede cambiar el comportamiento aunque elimine una advertencia.

Separar los datos del analizador de su interpretación permitió conservar los avisos relevantes y relegar los de menor impacto sin presentar hipótesis como defectos confirmados. La priorización también depende del alcance de las métricas y de la revisión del equipo.
