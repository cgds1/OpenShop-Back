import Category from "../models/Category.model.js";
import Product from "../models/Product.model.js";

// GET /categories — lista todas, en orden alfabético.
export async function listarCategorias(req, res) {
  const categorias = await Category.find().sort({ nombre: 1 });
  res.json(categorias);
}

// GET /categories/:id — detalle de una categoría.
export async function obtenerCategoria(req, res) {
  const categoria = await Category.findById(req.params.id);

  if (!categoria) {
    return res.status(404).json({ error: "Categoría no encontrada" });
  }

  res.json(categoria);
}

// POST /categories — crea una categoría.
export async function crearCategoria(req, res) {
  const categoria = await Category.create(req.body);
  res.status(201).json(categoria);
}

// PUT /categories/:id — actualiza una categoría existente.
export async function actualizarCategoria(req, res) {
  const categoria = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!categoria) {
    return res.status(404).json({ error: "Categoría no encontrada" });
  }

  res.json(categoria);
}

// DELETE /categories/:id — elimina una categoría.
// No se permite si todavía tiene productos: dejaría productos apuntando a una
// categoría inexistente y rompería el populate del catálogo.
export async function eliminarCategoria(req, res) {
  const enUso = await Product.countDocuments({ categoria_id: req.params.id });

  if (enUso > 0) {
    return res.status(409).json({
      error: `No se puede eliminar: la categoría tiene ${enUso} producto(s) asociado(s)`,
    });
  }

  const categoria = await Category.findByIdAndDelete(req.params.id);

  if (!categoria) {
    return res.status(404).json({ error: "Categoría no encontrada" });
  }

  res.json({ mensaje: "Categoría eliminada", id: categoria.id });
}
