# OpenShop — Backend

API REST de OpenShop (e-commerce) construida con **Express** y **MongoDB** (Mongoose), más la
carpeta `warehouse/` con el **data warehouse en PostgreSQL** (esquema estrella en SQL plano) y el
**ETL en Python** que lo alimenta desde MongoDB.

Las bases de datos corren en **Docker**; el servidor Express y el ETL corren en local.

```
Frontend (React + Vite, :5173)
        │  fetch
        ▼
API Express (:3000) ──► MongoDB (:27017)      ← datos operacionales
                              │
                warehouse/etl.py (Python)
                              ▼
                        PostgreSQL (:5432)    ← data warehouse (esquema estrella)
```

## Requisitos

- Node.js v20 LTS (o superior)
- [pnpm](https://pnpm.io/) — `npm install -g pnpm`
- Docker Desktop
- Python 3.10+ (solo para el ETL)

## Instalación y arranque

```bash
# 1. Bases de datos en Docker (Mongo :27017 + Postgres :5432)
docker compose up -d
docker ps                 # deben verse openshop_mongo y openshop_postgres

# 2. Variables de entorno
cp .env.example .env      # PowerShell: Copy-Item .env.example .env

# 3. Dependencias
pnpm install

# 4. Poblar MongoDB con datos de prueba
node seed.js

# 5. Levantar la API en http://localhost:3000
pnpm start                # o: node index.js
```

Con el servidor arriba, `GET http://localhost:3000/` responde `{ "status": "ok", ... }`.

> Desarrollo con recarga automática: `pnpm dev`.
> Resetear las DBs y borrar sus datos: `docker compose down -v`.

### El seed

`node seed.js` limpia las colecciones y las vuelve a poblar, así que se puede re-correr sin
duplicar. Inserta **4 categorías, 17 productos, 5 usuarios y 10 órdenes** (18 líneas de venta),
con fechas repartidas entre marzo y julio de 2026 para que el warehouse tenga variedad temporal.

## Variables de entorno

Definidas en `.env` (copiar de `.env.example`). El `.env` real **no se sube** al repo.

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `PORT` | Puerto de la API Express | `3000` |
| `MONGO_URI` | Conexión a MongoDB | `mongodb://localhost:27017/openshop_db` |
| `PG_HOST` | Host de PostgreSQL | `localhost` |
| `PG_PORT` | Puerto de PostgreSQL | `5432` |
| `PG_DB` | Base del warehouse | `openshop_warehouse` |
| `PG_USER` | Usuario de PostgreSQL | `admin` |
| `PG_PASSWORD` | Password de PostgreSQL | `admin123` |

---

## Endpoints

Base: `http://localhost:3000`

### Salud

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/` | Estado del servicio → `{ "status": "ok", "service": "OpenShop API" }` |

### Products

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/products` | Lista todos los productos |
| `GET` | `/products?categoria=<id>` | Filtra por categoría |
| `GET` | `/products/:id` | Detalle de un producto |
| `POST` | `/products` | Crea un producto |
| `PUT` | `/products/:id` | Actualiza un producto |
| `DELETE` | `/products/:id` | Elimina un producto |

`GET /products` devuelve `categoria_id` **poblado** como objeto `{_id, nombre, descripcion}`, no
como texto — el front puede mostrar el nombre de la categoría sin una segunda llamada.

### Categories

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/categories` | Lista todas las categorías |
| `GET` | `/categories/:id` | Detalle de una categoría |
| `POST` | `/categories` | Crea una categoría |
| `PUT` | `/categories/:id` | Actualiza una categoría |
| `DELETE` | `/categories/:id` | Elimina una categoría |

`DELETE /categories/:id` responde **409** si la categoría todavía tiene productos asociados, para
no dejar productos huérfanos. Los nombres de categoría son únicos (duplicado → **409**).

### Orders

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/orders` | Lista todas las órdenes |
| `GET` | `/orders/:id` | Detalle de una orden |
| `POST` | `/orders` | Crea una orden |
| `PUT` | `/orders/:id` | Actualiza el estado de una orden |

No hay `DELETE`: las órdenes son el histórico de ventas que consume el warehouse, así que se
cancelan (`estado: "cancelado"`) en vez de borrarse.

#### `POST /orders` — lógica especial

El body solo lleva `producto_id` y `cantidad` por ítem:

```jsonc
{
  "usuario_id": "<id de un usuario existente>",
  "items": [
    { "producto_id": "<id>", "cantidad": 2 },
    { "producto_id": "<id>", "cantidad": 1 }
  ]
}
```

El servidor **ignora** `nombre` y `precio_unitario` si vienen en el body y los resuelve contra la
base, para que el cliente no pueda alterar el precio. También calcula el `total`:

- `precio_unitario` = precio del producto **con su `descuento` ya aplicado**.
- `total` = suma de `cantidad × precio_unitario` de todos los ítems.
- `estado` inicial: siempre `pendiente`.

En `items[]` se guardan `nombre` y `precio_unitario` como *foto* del momento de la compra: si el
producto cambia de precio después, la orden histórica no se altera.

#### `PUT /orders/:id`

Solo acepta el estado: `{ "estado": "pendiente" | "completado" | "cancelado" }`. Cualquier otro
valor devuelve **400**.

### Users

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/users` | Lista todos los usuarios |
| `GET` | `/users/:id` | Detalle de un usuario |
| `POST` | `/users` | Crea un usuario |
| `PUT` | `/users/:id` | Actualiza un usuario |
| `DELETE` | `/users/:id` | Elimina un usuario |

`POST /users` recibe `password` en texto plano y guarda únicamente su hash (scrypt, `node:crypto`).
`password_hash` **nunca** aparece en las respuestas. Email duplicado → **409**.

### Códigos de estado

| Código | Cuándo |
|---|---|
| `200` | OK |
| `201` | Recurso creado (`POST`) |
| `400` | Body inválido o id malformado (`CastError` de Mongoose) |
| `404` | El recurso no existe |
| `409` | Conflicto: valor único duplicado o borrado con dependencias |
| `500` | Error inesperado del servidor |

El manejo de errores está centralizado en `src/middlewares/errorHandler.js`.

## CORS

La API permite el origen `http://localhost:5173` (frontend Vite en desarrollo), configurado en
`index.js`. Las respuestas incluyen `Access-Control-Allow-Origin: http://localhost:5173` y el
preflight `OPTIONS` responde `204` con los métodos y headers permitidos.

---

## Warehouse y ETL

El warehouse es un **esquema estrella** en PostgreSQL: una tabla de hechos (`fact_ventas`) rodeada
de cuatro dimensiones. El grano de la tabla de hechos es **una fila por cada producto vendido
dentro de una orden**.

### Diagrama E-R

```mermaid
erDiagram
    dim_producto  ||--o{ fact_ventas : "producto_id"
    dim_cliente   ||--o{ fact_ventas : "cliente_id"
    dim_categoria ||--o{ fact_ventas : "categoria_id"
    dim_fecha     ||--o{ fact_ventas : "fecha_id"

    fact_ventas {
        varchar venta_id PK "order_id-indice"
        varchar producto_id FK
        varchar cliente_id FK
        varchar categoria_id FK
        integer fecha_id FK
        integer cantidad
        numeric precio_unitario
        numeric total
        numeric descuento
    }

    dim_producto {
        varchar producto_id PK "ObjectId de Mongo"
        varchar nombre
        varchar marca
        numeric precio_base
    }

    dim_cliente {
        varchar cliente_id PK "ObjectId de Mongo"
        varchar nombre
        varchar email
        varchar ciudad
        varchar pais
    }

    dim_categoria {
        varchar categoria_id PK "ObjectId de Mongo"
        varchar nombre
    }

    dim_fecha {
        integer fecha_id PK "YYYYMMDD"
        date fecha_completa
        smallint anio
        smallint mes
        smallint dia
        smallint trimestre
        smallint dia_semana "0=domingo"
    }
```

Los `*_id` de las dimensiones son los **ObjectId de MongoDB en texto** (24 hex), así el ETL mapea
directo sin mantener una tabla de equivalencias.

### Archivos

| Archivo | Qué hace |
|---|---|
| `warehouse/schema.sql` | Crea las 5 tablas del esquema estrella, sus FK e índices |
| `warehouse/seed_warehouse.sql` | Siembra las dimensiones: el calendario 2026 de `dim_fecha` + filas demo en las otras tres |
| `warehouse/requirements.txt` | Dependencias del ETL (`pymongo`, `psycopg2-binary`, `python-dotenv`) |
| `warehouse/etl.py` | ETL `extract()` → `transform()` → `load()` |

### Crear el warehouse

```bash
psql -h localhost -U admin -d openshop_warehouse -f warehouse/schema.sql
psql -h localhost -U admin -d openshop_warehouse -f warehouse/seed_warehouse.sql
```

`schema.sql` hace `DROP TABLE IF EXISTS` antes de crear, y `seed_warehouse.sql` usa
`ON CONFLICT ... DO UPDATE`, así que ambos son re-ejecutables.

Las filas demo de `dim_producto` / `dim_cliente` / `dim_categoria` llevan IDs sintéticos
(`aaaa…`, `bbbb…`, `cccc…`) que nunca colisionan con los ObjectId reales. Sirven para consultar el
warehouse antes de correr el ETL y se borran así:

```sql
DELETE FROM dim_producto  WHERE producto_id  LIKE 'aaaa%';
DELETE FROM dim_cliente   WHERE cliente_id   LIKE 'bbbb%';
DELETE FROM dim_categoria WHERE categoria_id LIKE 'cccc%';
```

### Correr el ETL

```bash
# Entorno virtual (una sola vez)
python -m venv warehouse/.venv
warehouse/.venv/Scripts/pip install -r warehouse/requirements.txt   # Linux/mac: bin/pip

# Cargar MongoDB → PostgreSQL
warehouse/.venv/Scripts/python warehouse/etl.py                     # Linux/mac: bin/python
```

Qué hace cada paso:

- **`extract()`** — lee `products`, `users`, `orders` y `categories` de MongoDB con `pymongo`.
- **`transform()`** — mapea al esquema estrella: productos → `dim_producto`, usuarios →
  `dim_cliente`, categorías → `dim_categoria`, `order.createdAt` → `dim_fecha` (`fecha_id` en
  formato `YYYYMMDD`), y cada `order.items[]` → una fila de `fact_ventas` con
  `venta_id = "<order_id>-<índice>"`.
- **`load()`** — carga en PostgreSQL con `psycopg2` en una sola transacción, usando **upsert**
  (`ON CONFLICT DO UPDATE`) en las cinco tablas. Las dimensiones se cargan antes que los hechos
  por las FK.

Como el `venta_id` es determinista, **el ETL se puede re-correr las veces que haga falta sin
duplicar filas**: las órdenes ya cargadas se actualizan en vez de insertarse de nuevo.

Con los datos del seed, el ETL deja **18 filas en `fact_ventas`**.

### Consultas de ejemplo

```sql
-- Ventas por categoría
SELECT c.nombre, COUNT(*) AS lineas, SUM(f.total) AS total
FROM fact_ventas f
JOIN dim_categoria c ON c.categoria_id = f.categoria_id
GROUP BY c.nombre ORDER BY total DESC;

-- Ventas por mes
SELECT d.anio, d.mes, COUNT(*) AS lineas, SUM(f.total) AS total
FROM fact_ventas f
JOIN dim_fecha d ON d.fecha_id = f.fecha_id
GROUP BY d.anio, d.mes ORDER BY d.anio, d.mes;

-- Top clientes
SELECT cl.nombre, cl.ciudad, SUM(f.total) AS total
FROM fact_ventas f
JOIN dim_cliente cl ON cl.cliente_id = f.cliente_id
GROUP BY cl.nombre, cl.ciudad ORDER BY total DESC LIMIT 5;
```

---

## Flujo completo

```bash
docker compose up -d
psql -h localhost -U admin -d openshop_warehouse -f warehouse/schema.sql
psql -h localhost -U admin -d openshop_warehouse -f warehouse/seed_warehouse.sql
node seed.js
node index.js                              # API en :3000
warehouse/.venv/Scripts/python warehouse/etl.py
```

## Estructura

```
OpenShop-Back/
├── docker-compose.yml         # MongoDB 7 + PostgreSQL 16 (volumes nombrados)
├── index.js                   # app Express: CORS, JSON, rutas, errorHandler, listen
├── seed.js                    # puebla MongoDB con datos de prueba
├── .env.example               # plantilla de variables de entorno
├── src/
│   ├── db.js                  # conexión a MongoDB (Mongoose)
│   ├── models/                # schemas: Product, Category, Order, User
│   ├── routes/                # rutas por recurso
│   ├── controllers/           # lógica de cada recurso
│   ├── utils/password.js      # hash de contraseñas (scrypt)
│   └── middlewares/
│       └── errorHandler.js    # CastError→400, ValidationError→400, duplicado→409
└── warehouse/
    ├── schema.sql             # esquema estrella
    ├── seed_warehouse.sql     # semilla de las dimensiones
    ├── requirements.txt       # dependencias del ETL
    └── etl.py                 # ETL Mongo → PostgreSQL
```
