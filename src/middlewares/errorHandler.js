// Middleware de manejo de errores centralizado.
// Express reconoce este middleware por tener 4 argumentos (err, req, res, next).
// Express 5 reenvía aquí automáticamente los errores de los controllers async.
export default function errorHandler(err, req, res, next) {
  // ObjectId con formato inválido en la URL o en un filtro (ej: /products/abc).
  if (err.name === "CastError") {
    return res.status(400).json({ error: `Identificador inválido: ${err.value}` });
  }

  // Validaciones del schema de Mongoose (required, min, enum, ...).
  if (err.name === "ValidationError") {
    return res.status(400).json({
      error: "Datos inválidos",
      detalles: Object.values(err.errors).map((e) => e.message),
    });
  }

  // Violación de índice único (ej: dos categorías con el mismo nombre).
  if (err.code === 11000) {
    return res.status(409).json({
      error: "Ya existe un registro con ese valor",
      campos: Object.keys(err.keyValue ?? {}),
    });
  }

  console.error(err);

  const status = err.status || 500;
  res.status(status).json({
    error: err.message || "Error interno del servidor",
  });
}
