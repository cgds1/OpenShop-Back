import User from "../models/User.model.js";
import { hashPassword } from "../utils/password.js";

// GET /users — lista todos (sin el hash de contraseña, lo quita el modelo).
export async function listarUsuarios(req, res) {
  const usuarios = await User.find().sort({ createdAt: -1 });
  res.json(usuarios);
}

// GET /users/:id — detalle de un usuario.
export async function obtenerUsuario(req, res) {
  const usuario = await User.findById(req.params.id);

  if (!usuario) {
    return res.status(404).json({ error: "Usuario no encontrado" });
  }

  res.json(usuario);
}

// POST /users — crea un usuario. Recibe `password` en texto plano y guarda solo su hash.
export async function crearUsuario(req, res) {
  const { password, password_hash, ...datos } = req.body;

  if (!password) {
    return res.status(400).json({ error: "El campo 'password' es obligatorio" });
  }

  const usuario = await User.create({ ...datos, password_hash: hashPassword(password) });
  res.status(201).json(usuario);
}

// PUT /users/:id — actualiza un usuario. Si viene `password`, se re-hashea.
export async function actualizarUsuario(req, res) {
  const { password, password_hash, ...datos } = req.body;

  if (password) {
    datos.password_hash = hashPassword(password);
  }

  const usuario = await User.findByIdAndUpdate(req.params.id, datos, {
    new: true,
    runValidators: true,
  });

  if (!usuario) {
    return res.status(404).json({ error: "Usuario no encontrado" });
  }

  res.json(usuario);
}

// DELETE /users/:id — elimina un usuario.
export async function eliminarUsuario(req, res) {
  const usuario = await User.findByIdAndDelete(req.params.id);

  if (!usuario) {
    return res.status(404).json({ error: "Usuario no encontrado" });
  }

  res.json({ mensaje: "Usuario eliminado", id: usuario.id });
}
