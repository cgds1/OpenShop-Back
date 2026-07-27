-- OpenShop — Semilla del Data Warehouse (PostgreSQL)
-- Puebla las 4 dimensiones del esquema estrella creado por warehouse/schema.sql.
--
-- Ejecutar:  psql -h localhost -U admin -d openshop_warehouse -f warehouse/seed_warehouse.sql
--
-- Es re-ejecutable: todos los INSERT usan ON CONFLICT ... DO UPDATE, así que correrlo
-- dos veces no duplica filas ni falla.
--
-- Qué siembra cada dimensión:
--   · dim_fecha  → el calendario completo de 2026. Es la única dimensión que NO sale de
--                  MongoDB: se genera aquí para que el ETL siempre encuentre la fecha_id
--                  de cualquier orden del año.
--   · dim_producto / dim_cliente / dim_categoria → unas pocas filas DEMO, para poder
--                  consultar el warehouse antes de correr el ETL. Sus IDs son sintéticos
--                  (aaaa.../bbbb.../cccc...) y nunca colisionan con los ObjectId reales
--                  de MongoDB, que son los que carga warehouse/etl.py.
--
-- Para borrar solo las filas demo:
--   DELETE FROM dim_producto  WHERE producto_id  LIKE 'aaaa%';
--   DELETE FROM dim_cliente   WHERE cliente_id   LIKE 'bbbb%';
--   DELETE FROM dim_categoria WHERE categoria_id LIKE 'cccc%';

BEGIN;

-- ---------------------------------------------------------------- dim_fecha
-- Calendario de todo 2026 (365 días). dia_semana con la convención del schema:
-- 0 = domingo ... 6 = sábado, que es justo lo que devuelve EXTRACT(DOW).

INSERT INTO dim_fecha (fecha_id, fecha_completa, anio, mes, dia, trimestre, dia_semana)
SELECT
    TO_CHAR(d, 'YYYYMMDD')::INTEGER,
    d::DATE,
    EXTRACT(YEAR    FROM d)::SMALLINT,
    EXTRACT(MONTH   FROM d)::SMALLINT,
    EXTRACT(DAY     FROM d)::SMALLINT,
    EXTRACT(QUARTER FROM d)::SMALLINT,
    EXTRACT(DOW     FROM d)::SMALLINT
FROM generate_series('2026-01-01'::DATE, '2026-12-31'::DATE, INTERVAL '1 day') AS d
ON CONFLICT (fecha_id) DO UPDATE SET
    fecha_completa = EXCLUDED.fecha_completa,
    anio           = EXCLUDED.anio,
    mes            = EXCLUDED.mes,
    dia            = EXCLUDED.dia,
    trimestre      = EXCLUDED.trimestre,
    dia_semana     = EXCLUDED.dia_semana;

-- ---------------------------------------------------------------- dim_categoria (demo)

INSERT INTO dim_categoria (categoria_id, nombre) VALUES
    ('cccccccccccccccccccccc01', 'Ropa'),
    ('cccccccccccccccccccccc02', 'Electrónica'),
    ('cccccccccccccccccccccc03', 'Hogar'),
    ('cccccccccccccccccccccc04', 'Accesorios')
ON CONFLICT (categoria_id) DO UPDATE SET
    nombre = EXCLUDED.nombre;

-- ---------------------------------------------------------------- dim_producto (demo)

INSERT INTO dim_producto (producto_id, nombre, marca, precio_base) VALUES
    ('aaaaaaaaaaaaaaaaaaaaaa01', 'Camiseta básica de algodón', 'OpenBrand',  19.99),
    ('aaaaaaaaaaaaaaaaaaaaaa02', 'Audífonos Bluetooth',        'SoundWave',  89.99),
    ('aaaaaaaaaaaaaaaaaaaaaa03', 'Cafetera de goteo 12 tazas', 'MorningBrew', 68.90)
ON CONFLICT (producto_id) DO UPDATE SET
    nombre      = EXCLUDED.nombre,
    marca       = EXCLUDED.marca,
    precio_base = EXCLUDED.precio_base;

-- ---------------------------------------------------------------- dim_cliente (demo)

INSERT INTO dim_cliente (cliente_id, nombre, email, ciudad, pais) VALUES
    ('bbbbbbbbbbbbbbbbbbbbbb01', 'Ana Torres',   'ana.torres@example.com',   'Barquisimeto', 'Venezuela'),
    ('bbbbbbbbbbbbbbbbbbbbbb02', 'Luis Herrera', 'luis.herrera@example.com', 'Caracas',      'Venezuela'),
    ('bbbbbbbbbbbbbbbbbbbbbb03', 'María Gómez',  'maria.gomez@example.com',  'Bogotá',       'Colombia')
ON CONFLICT (cliente_id) DO UPDATE SET
    nombre = EXCLUDED.nombre,
    email  = EXCLUDED.email,
    ciudad = EXCLUDED.ciudad,
    pais   = EXCLUDED.pais;

COMMIT;
