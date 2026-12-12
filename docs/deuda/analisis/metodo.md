# Método: líneas por archivo y puntos calientes

## Criterio

- **Complejidad:** número de líneas de cada archivo (`wc -l`). Es la misma regla para todos los archivos y no requiere instalar nada.
- **Archivos incluidos:** los versionados dentro de `lumiereApp/` con extensión `.ts`, `.tsx`, `.js` o `.mjs`. Se excluyen los modelos generados (`/generated/`), porque no se editan a mano. No se mide la carpeta `src/` de la raíz: es la rodaja vertical de una práctica anterior y ya no forma parte del sistema.
- **Frecuencia de cambio:** número de commits que tocaron cada archivo desde `2026-09-01`.
- **Punto caliente:** `cambios * complejidad`. Un archivo pesa más en la lista cuando es largo y además se modifica seguido. Solo se consideran archivos que existen hoy; los borrados o renombrados aparecen en el historial pero no en el cruce.

## Comandos

Desde la raíz del repositorio, en Git Bash:

```bash
git ls-files 'lumiereApp/*.ts' 'lumiereApp/*.tsx' 'lumiereApp/*.js' 'lumiereApp/*.mjs' | grep -v '/generated/' | xargs wc -l | grep -v ' total$' | sort -rn > docs/deuda/analisis/lineas.txt

git log --since="2026-09-01" --name-only --pretty=format: -- lumiereApp | grep -E "[.](ts|tsx|js|mjs)$" | grep -v '/generated/' | sort | uniq -c | sort -rn > docs/deuda/analisis/cambios.txt

awk 'NR==FNR { lineas[$2]=$1; next } ($2 in lineas) { printf "%s,%d,%d,%d\n", $2, $1, lineas[$2], $1*lineas[$2] }' docs/deuda/analisis/lineas.txt docs/deuda/analisis/cambios.txt | sort -t, -k4 -rn | head -30 > cuerpo.csv
{ echo "archivo,cambios,complejidad,producto"; cat cuerpo.csv; } > docs/deuda/puntos-calientes.csv
```

## Archivos generados

- `docs/deuda/analisis/lineas.txt`: líneas por archivo, de mayor a menor.
- `docs/deuda/analisis/cambios.txt`: cambios por archivo desde `2026-09-01`.
- `docs/deuda/puntos-calientes.csv`: los 30 primeros por `producto`. Los 10 primeros son candidatos para el backlog.