import Order from "../models/Order.model.js";
import Product from "../models/Product.model.js";
import User from "../models/User.model.js";

const ESTADOS = ["pendiente", "completado", "cancelado"];

const USUARIO_POPULATE = { path: "usuario_id", select: "nombre email ciudad pais" };

// Redondeo a 2 decimales, para no arrastrar errores de coma flotante en los totales.
const redondear = (n) => Math.round(n * 100) / 100;

// GET /orders — lista todas, de la más reciente a la más antigua.
export async function listarOrdenes(req, res) {
  const ordenes = await Order.find()
    .populate(USUARIO_POPULATE)
    .sort({ createdAt: -1 });

  res.json(ordenes);
}

// GET /orders/:id — detalle de una orden.
export async function obtenerOrden(req, res) {
  const orden = await Order.findById(req.params.id).populate(USUARIO_POPULATE);

  if (!orden) {
    return res.status(404).json({ error: "Orden no encontrada" });
  }

  res.json(orden);
}

// POST /orders — crea una orden a partir de usuario_id + items[{producto_id, cantidad}].
//
// El nombre, el precio y el total NO se toman del body: se resuelven contra la base.
// Así el cliente no puede alterar el precio de una compra, y la orden guarda la "foto"
// real del producto en el momento en que se vendió.
export async function crearOrden(req, res) {
  const { usuario_id, items } = req.body;

  if (!usuario_id) {
    return res.status(400).json({ error: "El campo 'usuario_id' es obligatorio" });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "La orden debe tener al menos un ítem" });
  }

  const usuario = await User.findById(usuario_id);
  if (!usuario) {
    return res.status(400).json({ error: `Usuario no encontrado: ${usuario_id}` });
  }

  // Una sola consulta para todos los productos de la orden.
  const productos = await Product.find({ _id: { $in: items.map((i) => i.producto_id) } });
  const porId = new Map(productos.map((p) => [p.id, p]));

  const itemsResueltos = [];

  for (const item of items) {
    const producto = porId.get(String(item.producto_id));

    if (!producto) {
      return res.status(400).json({ error: `Producto no encontrado: ${item.producto_id}` });
    }

    const cantidad = Number(item.cantidad);
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      return res.status(400).json({
        error: `Cantidad inválida para el producto ${producto.nombre}: debe ser un entero >= 1`,
      });
    }

    // Precio realmente pagado por unidad: el precio del producto con su descuento aplicado.
    const precio_unitario = redondear(producto.precio * (1 - producto.descuento / 100));

    itemsResueltos.push({
      producto_id: producto.id,
      nombre: producto.nombre,
      cantidad,
      precio_unitario,
    });
  }

  const total = redondear(
    itemsResueltos.reduce((suma, i) => suma + i.cantidad * i.precio_unitario, 0)
  );

  const orden = await Order.create({ usuario_id, items: itemsResueltos, total });
  await orden.populate(USUARIO_POPULATE);

  res.status(201).json(orden);
}

// PUT /orders/:id — actualiza el estado de la orden.
// Solo se permite cambiar el estado: los ítems y el total quedan como registro histórico.
export async function actualizarOrden(req, res) {
  const { estado } = req.body;

  if (!estado) {
    return res.status(400).json({ error: "El campo 'estado' es obligatorio" });
  }

  if (!ESTADOS.includes(estado)) {
    return res.status(400).json({
      error: `Estado inválido: '${estado}'. Valores permitidos: ${ESTADOS.join(", ")}`,
    });
  }

  const orden = await Order.findByIdAndUpdate(
    req.params.id,
    { estado },
    { new: true, runValidators: true }
  ).populate(USUARIO_POPULATE);

  if (!orden) {
    return res.status(404).json({ error: "Orden no encontrada" });
  }

  res.json(orden);
}
