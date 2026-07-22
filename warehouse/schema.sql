-- OpenShop — Data Warehouse (PostgreSQL)
-- Esquema estrella: una tabla de hechos (fact_ventas) rodeada de 4 dimensiones.
-- Se alimenta desde MongoDB con warehouse/etl.py.
--
-- Ejecutar:  psql -h localhost -U admin -d openshop_warehouse -f warehouse/schema.sql
--
-- Los *_id de las dimensiones son los ObjectId de MongoDB en texto (24 caracteres hex),
-- así el ETL puede mapear directo sin mantener una tabla de equivalencias.

DROP TABLE IF EXISTS fact_ventas;
DROP TABLE IF EXISTS dim_producto;
DROP TABLE IF EXISTS dim_cliente;
DROP TABLE IF EXISTS dim_categoria;
DROP TABLE IF EXISTS dim_fecha;

-- ---------------------------------------------------------------- dimensiones

CREATE TABLE dim_producto (
    producto_id  VARCHAR(24)   PRIMARY KEY,
    nombre       VARCHAR(200)  NOT NULL,
    marca        VARCHAR(100),
    precio_base  NUMERIC(12, 2) NOT NULL
);

CREATE TABLE dim_cliente (
    cliente_id  VARCHAR(24)   PRIMARY KEY,
    nombre      VARCHAR(150)  NOT NULL,
    email       VARCHAR(150)  NOT NULL,
    ciudad      VARCHAR(100),
    pais        VARCHAR(100)
);

CREATE TABLE dim_categoria (
    categoria_id  VARCHAR(24)  PRIMARY KEY,
    nombre        VARCHAR(100) NOT NULL
);

-- fecha_id en formato YYYYMMDD (ej: 20260721). Entero para que sea liviano de indexar.
CREATE TABLE dim_fecha (
    fecha_id        INTEGER  PRIMARY KEY,
    fecha_completa  DATE     NOT NULL,
    anio            SMALLINT NOT NULL,
    mes             SMALLINT NOT NULL,
    dia             SMALLINT NOT NULL,
    trimestre       SMALLINT NOT NULL,
    dia_semana      SMALLINT NOT NULL   -- 0 = domingo ... 6 = sábado
);

-- ---------------------------------------------------------------- tabla de hechos

-- Grano: UNA fila por cada producto vendido dentro de una orden.
-- venta_id = "<order_id>-<indice del item>", para que el ETL pueda reprocesar
-- las mismas órdenes (upsert) sin duplicar filas.
CREATE TABLE fact_ventas (
    venta_id         VARCHAR(64)    PRIMARY KEY,
    producto_id      VARCHAR(24)    REFERENCES dim_producto (producto_id),
    cliente_id       VARCHAR(24)    REFERENCES dim_cliente (cliente_id),
    categoria_id     VARCHAR(24)    REFERENCES dim_categoria (categoria_id),
    fecha_id         INTEGER        REFERENCES dim_fecha (fecha_id),
    cantidad         INTEGER        NOT NULL,
    precio_unitario  NUMERIC(12, 2) NOT NULL,
    total            NUMERIC(12, 2) NOT NULL,
    descuento        NUMERIC(5, 2)  NOT NULL DEFAULT 0
);

-- Índices sobre las FK: aceleran los cruces por dimensión (ventas por mes,
-- por categoría, por cliente...).
CREATE INDEX idx_fact_ventas_producto  ON fact_ventas (producto_id);
CREATE INDEX idx_fact_ventas_cliente   ON fact_ventas (cliente_id);
CREATE INDEX idx_fact_ventas_categoria ON fact_ventas (categoria_id);
CREATE INDEX idx_fact_ventas_fecha     ON fact_ventas (fecha_id);
