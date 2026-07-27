import "dotenv/config";

import express from "express";
import cors from "cors";

import connectDB from "./src/db.js";
import errorHandler from "./src/middlewares/errorHandler.js";
import productsRoutes from "./src/routes/products.routes.js";
import categoriesRoutes from "./src/routes/categories.routes.js";
import ordersRoutes from "./src/routes/orders.routes.js";
import usersRoutes from "./src/routes/users.routes.js";

const app = express();
const PORT = process.env.PORT || 3000;

// CORS: permitir el frontend de Vite en desarrollo.
app.use(cors({ origin: "http://localhost:5173" }));

// Parseo de JSON en el body.
app.use(express.json());

// Ruta de salud.
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "OpenShop API" });
});

// Rutas de la API.
app.use("/products", productsRoutes);
app.use("/categories", categoriesRoutes);
app.use("/orders", ordersRoutes);
app.use("/users", usersRoutes);

// Manejo de errores (debe ir al final, tras las rutas).
app.use(errorHandler);

// Conectar a MongoDB y luego levantar el servidor.
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✓ API OpenShop escuchando en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("✗ No se pudo conectar a MongoDB:", err.message);
    process.exit(1);
  });
