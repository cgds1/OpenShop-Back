import { Router } from "express";

import {
  listarOrdenes,
  obtenerOrden,
  crearOrden,
  actualizarOrden,
} from "../controllers/orders.controller.js";

const router = Router();

router.get("/", listarOrdenes);
router.get("/:id", obtenerOrden);
router.post("/", crearOrden);
router.put("/:id", actualizarOrden);

export default router;
