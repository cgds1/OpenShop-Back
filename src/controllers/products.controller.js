import Product from "../models/Product.model.js";

// Campos de la categoría que se devuelven al hacer populate.
const CATEGORIA_POPULATE = { path: "categoria_id", select: "nombre descripcion" };

// GET /products — lista todos. Filtro opcional por categoría: ?categoria=<id>
export async function listarProductos(req, res) {
  const filtro = {};
  if (req.query.categoria) {
    filtro.categoria_id = req.query.categoria;
  }

  const productos = await Product.find(filtro)
    .populate(CATEGORIA_POPULATE)
    .sort({ createdAt: -1 });

  res.json(productos);
}

// GET /products/:id — detalle de un producto.
export async function obtenerProducto(req, res) {
  const producto = await Product.findById(req.params.id).populate(CATEGORIA_POPULATE);

  if (!producto) {
    return res.status(404).json({ error: "Producto no encontrado" });
  }

  res.json(producto);
}

// POST /products — crea un producto.
export async function crearProducto(req, res) {
  const producto = await Product.create(req.body);
  await producto.populate(CATEGORIA_POPULATE);

  res.status(201).json(producto);
}

// PUT /products/:id — actualiza un producto existente.
export async function actualizarProducto(req, res) {
  const producto = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true, // devuelve el documento ya actualizado
    runValidators: true, // aplica las validaciones del schema también al editar
  }).populate(CATEGORIA_POPULATE);

  if (!producto) {
    return res.status(404).json({ error: "Producto no encontrado" });
  }

  res.json(producto);
}

// DELETE /products/:id — elimina un producto.
export async function eliminarProducto(req, res) {
  const producto = await Product.findByIdAndDelete(req.params.id);

  if (!producto) {
    return res.status(404).json({ error: "Producto no encontrado" });
  }

  res.json({ mensaje: "Producto eliminado", id: producto.id });
}
