import crypto from "node:crypto";

// Hash de contraseñas con scrypt, que viene incluido en Node (sin dependencias extra).
// Se guarda como "<salt>:<hash>" para poder verificar después con el mismo salt.
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

// Compara una contraseña en texto plano contra un hash guardado.
export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;

  const intento = crypto.scryptSync(password, salt, 64);
  const guardado = Buffer.from(hash, "hex");

  // timingSafeEqual exige buffers del mismo largo.
  if (intento.length !== guardado.length) return false;
  return crypto.timingSafeEqual(intento, guardado);
}
