import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    descripcion: { type: String, trim: true, default: "" },
    precio: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    marca: { type: String, trim: true, default: "" },
    imagen_url: { type: String, trim: true, default: "" },
    categoria_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    talla: { type: String, trim: true, default: "" },
    color: { type: String, trim: true, default: "" },
    material: { type: String, trim: true, default: "" },

    descuento: { type: Number, min: 0, max: 100, default: 0 },
  },
  { timestamps: true, versionKey: false }
);

export default mongoose.model("Product", ProductSchema, "products");
