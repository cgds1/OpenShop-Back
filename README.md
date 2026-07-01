# OpenShop — Backend

API REST de OpenShop (e-commerce) construida con **Express** y **MongoDB** (Mongoose), más la
carpeta `warehouse/` para el data warehouse en **PostgreSQL** (SQL + ETL, en fases posteriores).

Las bases de datos (MongoDB y PostgreSQL) corren en **Docker**; el servidor Express corre local con
Node.

## Requisitos

- Node.js v20 LTS (o superior)
- [pnpm](https://pnpm.io/) — `npm install -g pnpm`
- Docker Desktop

## Levantar el entorno

```bash
# 1. Bases de datos en Docker (Mongo :27017 + Postgres :5432)
docker compose up -d
docker ps                 # deben verse openshop_mongo y openshop_postgres

# 2. Variables de entorno
cp .env.example .env      # PowerShell: Copy-Item .env.example .env

# 3. Dependencias
pnpm install

# 4. Levantar la API en http://localhost:3000
pnpm start                # o: node index.js
```

Con el servidor arriba, `GET http://localhost:3000/` responde `{ "status": "ok", ... }`.

> Para desarrollo con recarga automática: `pnpm dev`.
> Para resetear las DBs y borrar sus datos: `docker compose down -v`.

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

## Estructura

```
OpenShop-Back/
├── docker-compose.yml     # MongoDB 7 + PostgreSQL 16 (volumes nombrados)
├── index.js               # app Express: CORS, JSON, ruta de salud, listen
├── .env.example           # plantilla de variables de entorno
├── src/
│   ├── db.js              # conexión a MongoDB (Mongoose)
│   ├── routes/            # rutas de la API (próximas fases)
│   ├── controllers/       # lógica de cada recurso (próximas fases)
│   ├── models/            # schemas Mongoose (próximas fases)
│   └── middlewares/
│       └── errorHandler.js
└── warehouse/             # esquema estrella (SQL) + ETL en Python (fases 05–06)
```

## CORS

La API permite el origen `http://localhost:5173` (frontend Vite en desarrollo).
