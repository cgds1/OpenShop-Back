// Middleware de manejo de errores centralizado.
// Aún no se engancha a rutas (eso llega con el CRUD), pero queda listo.
// Express reconoce este middleware por tener 4 argumentos (err, req, res, next).
export default function errorHandler(err, req, res, next) {
  console.error(err);

  const status = err.status || 500;
  res.status(status).json({
    error: err.message || "Error interno del servidor",
  });
}
