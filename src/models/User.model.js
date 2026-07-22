import mongoose from "mongoose";

// Usuario / cliente de la tienda. Nunca se guarda la contraseña en texto plano.
const userSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password_hash: { type: String, required: true },
    ciudad: { type: String, trim: true, default: "" },
    pais: { type: String, trim: true, default: "" },

    // Aporte de @Ppitaghage (diagrama E-R de esta fase). Opcional: dato de contacto
    // para el pedido. Su propuesta de "sexo" se descartó por no usarse en la app.
    telefono: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema, "users");
