import { app } from './app.ts'
import { config } from './config.ts'
import { asegurarCatalogoEnBD } from './infrastructure/catalogo.db.ts'

// Express 5 entrega los errores de listen (p. ej. puerto ocupado) en este callback.
app.listen(config.port, (error?: Error) => {
  if (error) throw error
  console.log(`Backend escuchando en http://localhost:${config.port}`)
  void asegurarCatalogoEnBD().then((ok) => {
    if (ok) console.log('Catálogo Lumiere sincronizado con PostgreSQL')
  })
})
