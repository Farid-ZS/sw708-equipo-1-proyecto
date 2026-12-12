-- Esquema completo de Lumiere (Catálogo, Cines, Funciones, Dulcería, Usuarios y Cancelaciones)
-- Complementa 01_create_boletos.sql sin alterar la tabla boletos.

CREATE TABLE IF NOT EXISTS sedes (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL UNIQUE,
    ciudad VARCHAR(80) NOT NULL,
    direccion VARCHAR(255) NOT NULL,
    salas INTEGER NOT NULL DEFAULT 6,
    formatos JSONB NOT NULL DEFAULT '["2D"]'::jsonb
);

CREATE TABLE IF NOT EXISTS peliculas (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(160) NOT NULL UNIQUE,
    sinopsis TEXT NOT NULL,
    generos JSONB NOT NULL DEFAULT '[]'::jsonb,
    duracion_min INTEGER NOT NULL,
    clasificacion VARCHAR(10) NOT NULL,
    tono INTEGER NOT NULL DEFAULT 36,
    imagen TEXT,
    estado VARCHAR(20) NOT NULL DEFAULT 'cartelera',
    es_estreno BOOLEAN NOT NULL DEFAULT FALSE,
    formatos JSONB NOT NULL DEFAULT '["2D"]'::jsonb,
    fecha_estreno VARCHAR(20),
    director VARCHAR(120),
    reparto JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS funciones (
    id SERIAL PRIMARY KEY,
    pelicula_id INTEGER NOT NULL REFERENCES peliculas(id) ON DELETE CASCADE,
    sede_id INTEGER NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
    sala VARCHAR(40) NOT NULL DEFAULT 'Sala 1',
    fecha VARCHAR(20) NOT NULL,
    hora VARCHAR(10) NOT NULL,
    idioma VARCHAR(30) NOT NULL,
    formato VARCHAR(10) NOT NULL,
    precio NUMERIC(8,2) NOT NULL DEFAULT 22.00
);

CREATE TABLE IF NOT EXISTS productos_confiteria (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(140) NOT NULL UNIQUE,
    descripcion TEXT NOT NULL,
    categoria VARCHAR(40) NOT NULL,
    precio NUMERIC(8,2) NOT NULL,
    tono INTEGER NOT NULL DEFAULT 36,
    imagen TEXT,
    destacado BOOLEAN NOT NULL DEFAULT FALSE,
    disponible BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ventas_confiteria (
    id UUID PRIMARY KEY,
    sede_id INTEGER,
    nombre_cliente VARCHAR(150) NOT NULL,
    items JSONB NOT NULL,
    total NUMERIC(10,2) NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY,
    nombre VARCHAR(140) NOT NULL,
    correo VARCHAR(160) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    rol VARCHAR(20) NOT NULL DEFAULT 'cliente',
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cancelaciones (
    id UUID PRIMARY KEY,
    boleto_id UUID NOT NULL,
    funcion_id VARCHAR(50) NOT NULL,
    asiento VARCHAR(10) NOT NULL,
    nombre_cliente VARCHAR(150) NOT NULL,
    motivo TEXT NOT NULL,
    cancelado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

