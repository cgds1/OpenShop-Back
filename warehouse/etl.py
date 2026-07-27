"""ETL de OpenShop: MongoDB (operacional) -> PostgreSQL (data warehouse).

Lee las colecciones products / users / orders / categories de MongoDB, las mapea al
esquema estrella de warehouse/schema.sql y las carga en PostgreSQL.

Grano de la tabla de hechos: UNA fila por cada item de cada orden.
El venta_id es "<order_id>-<indice del item>", lo que permite re-correr el ETL las veces
que haga falta: la carga es un upsert (ON CONFLICT DO UPDATE) y no duplica filas.

Uso:
    python warehouse/etl.py

Requiere el .env de la raiz del repo (MONGO_URI, PG_HOST, PG_PORT, PG_DB, PG_USER,
PG_PASSWORD) y las dependencias de warehouse/requirements.txt.
"""

import logging
import os
import sys
from pathlib import Path

import psycopg2
from dotenv import load_dotenv
from psycopg2.extras import execute_values
from pymongo import MongoClient

RAIZ = Path(__file__).resolve().parent.parent
load_dotenv(RAIZ / ".env")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("etl")

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/openshop_db")
PG_CONFIG = {
    "host": os.getenv("PG_HOST", "localhost"),
    "port": os.getenv("PG_PORT", "5432"),
    "dbname": os.getenv("PG_DB", "openshop_warehouse"),
    "user": os.getenv("PG_USER", "admin"),
    "password": os.getenv("PG_PASSWORD", "admin123"),
}


# --------------------------------------------------------------------- extract


def extract():
    """Lee las 4 colecciones de MongoDB y devuelve los documentos crudos."""
    cliente = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    try:
        db = cliente.get_default_database()
        datos = {
            "products": list(db["products"].find()),
            "users": list(db["users"].find()),
            "orders": list(db["orders"].find()),
            "categories": list(db["categories"].find()),
        }
    finally:
        cliente.close()

    log.info(
        "extract: %d products, %d users, %d orders, %d categories",
        len(datos["products"]),
        len(datos["users"]),
        len(datos["orders"]),
        len(datos["categories"]),
    )
    return datos


# ------------------------------------------------------------------- transform


def _fila_fecha(fecha):
    """Convierte un datetime en la fila de dim_fecha (fecha_id = YYYYMMDD)."""
    # Python usa 0 = lunes; el schema documenta 0 = domingo ... 6 = sabado.
    dia_semana = (fecha.weekday() + 1) % 7
    trimestre = (fecha.month - 1) // 3 + 1
    return (
        int(fecha.strftime("%Y%m%d")),
        fecha.date(),
        fecha.year,
        fecha.month,
        fecha.day,
        trimestre,
        dia_semana,
    )


def transform(datos):
    """Mapea los documentos de Mongo a las filas del esquema estrella."""
    dim_producto = [
        (
            str(p["_id"]),
            p["nombre"],
            p.get("marca") or None,
            float(p["precio"]),
        )
        for p in datos["products"]
    ]

    dim_cliente = [
        (
            str(u["_id"]),
            u["nombre"],
            u["email"],
            u.get("ciudad") or None,
            u.get("pais") or None,
        )
        for u in datos["users"]
    ]

    dim_categoria = [(str(c["_id"]), c["nombre"]) for c in datos["categories"]]

    # Indices auxiliares para resolver la categoria y el descuento de cada item.
    productos_por_id = {str(p["_id"]): p for p in datos["products"]}

    dim_fecha = {}
    fact_ventas = []
    huerfanos = 0

    for orden in datos["orders"]:
        fila_fecha = _fila_fecha(orden["createdAt"])
        fecha_id = fila_fecha[0]
        dim_fecha[fecha_id] = fila_fecha

        for indice, item in enumerate(orden.get("items", [])):
            producto_id = str(item["producto_id"])
            producto = productos_por_id.get(producto_id)
            if producto is None:
                # El producto ya no existe en Mongo: se salta para no violar la FK
                # de fact_ventas contra dim_producto.
                huerfanos += 1
                log.warning(
                    "transform: item %d de la orden %s apunta al producto %s, "
                    "que ya no existe; se omite",
                    indice,
                    orden["_id"],
                    producto_id,
                )
                continue

            cantidad = int(item["cantidad"])
            precio_unitario = float(item["precio_unitario"])
            fact_ventas.append(
                (
                    f"{orden['_id']}-{indice}",
                    producto_id,
                    str(orden["usuario_id"]),
                    str(producto["categoria_id"]),
                    fecha_id,
                    cantidad,
                    precio_unitario,
                    round(cantidad * precio_unitario, 2),
                    float(producto.get("descuento") or 0),
                )
            )

    if huerfanos:
        log.warning("transform: %d items omitidos por producto inexistente", huerfanos)

    log.info(
        "transform: %d dim_producto, %d dim_cliente, %d dim_categoria, "
        "%d dim_fecha, %d fact_ventas",
        len(dim_producto),
        len(dim_cliente),
        len(dim_categoria),
        len(dim_fecha),
        len(fact_ventas),
    )
    return {
        "dim_producto": dim_producto,
        "dim_cliente": dim_cliente,
        "dim_categoria": dim_categoria,
        "dim_fecha": list(dim_fecha.values()),
        "fact_ventas": fact_ventas,
    }


# ------------------------------------------------------------------------ load

# Un upsert por tabla. Las dimensiones se cargan primero: fact_ventas tiene FK
# contra las cuatro.
UPSERTS = [
    (
        "dim_producto",
        """
        INSERT INTO dim_producto (producto_id, nombre, marca, precio_base)
        VALUES %s
        ON CONFLICT (producto_id) DO UPDATE SET
            nombre      = EXCLUDED.nombre,
            marca       = EXCLUDED.marca,
            precio_base = EXCLUDED.precio_base
        """,
    ),
    (
        "dim_cliente",
        """
        INSERT INTO dim_cliente (cliente_id, nombre, email, ciudad, pais)
        VALUES %s
        ON CONFLICT (cliente_id) DO UPDATE SET
            nombre = EXCLUDED.nombre,
            email  = EXCLUDED.email,
            ciudad = EXCLUDED.ciudad,
            pais   = EXCLUDED.pais
        """,
    ),
    (
        "dim_categoria",
        """
        INSERT INTO dim_categoria (categoria_id, nombre)
        VALUES %s
        ON CONFLICT (categoria_id) DO UPDATE SET
            nombre = EXCLUDED.nombre
        """,
    ),
    (
        "dim_fecha",
        """
        INSERT INTO dim_fecha
            (fecha_id, fecha_completa, anio, mes, dia, trimestre, dia_semana)
        VALUES %s
        ON CONFLICT (fecha_id) DO UPDATE SET
            fecha_completa = EXCLUDED.fecha_completa,
            anio           = EXCLUDED.anio,
            mes            = EXCLUDED.mes,
            dia            = EXCLUDED.dia,
            trimestre      = EXCLUDED.trimestre,
            dia_semana     = EXCLUDED.dia_semana
        """,
    ),
    (
        "fact_ventas",
        """
        INSERT INTO fact_ventas
            (venta_id, producto_id, cliente_id, categoria_id, fecha_id,
             cantidad, precio_unitario, total, descuento)
        VALUES %s
        ON CONFLICT (venta_id) DO UPDATE SET
            producto_id     = EXCLUDED.producto_id,
            cliente_id      = EXCLUDED.cliente_id,
            categoria_id    = EXCLUDED.categoria_id,
            fecha_id        = EXCLUDED.fecha_id,
            cantidad        = EXCLUDED.cantidad,
            precio_unitario = EXCLUDED.precio_unitario,
            total           = EXCLUDED.total,
            descuento       = EXCLUDED.descuento
        """,
    ),
]


def load(filas):
    """Carga las filas en PostgreSQL con upsert, en una sola transaccion."""
    conexion = psycopg2.connect(**PG_CONFIG)
    try:
        with conexion, conexion.cursor() as cursor:
            for tabla, sentencia in UPSERTS:
                datos = filas[tabla]
                if not datos:
                    log.info("load: %s sin filas, se omite", tabla)
                    continue
                execute_values(cursor, sentencia, datos, page_size=500)
                log.info("load: %s <- %d filas (upsert)", tabla, len(datos))
    finally:
        conexion.close()

    log.info("load: commit OK")


# ------------------------------------------------------------------------ main


def main():
    log.info("ETL OpenShop: Mongo (%s) -> Postgres (%s)", MONGO_URI, PG_CONFIG["dbname"])
    datos = extract()
    filas = transform(datos)
    load(filas)
    log.info("ETL completado: %d filas en fact_ventas", len(filas["fact_ventas"]))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:  # noqa: BLE001 - el script es de linea de comandos
        log.error("ETL fallido: %s", error)
        sys.exit(1)
