import mongoose from "mongoose";

// Producto del catálogo. Pertenece a una categoría (categoria_id).
const productSchema = new mongoose.Schema(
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

    // Atributos de variante propuestos por @Ppitaghage en el diagrama E-R de esta fase.
    // Son opcionales: aplican a ropa/calzado, pero no a electrónica u hogar.
    talla: { type: String, trim: true, default: "" },
    color: { type: String, trim: true, default: "" },
    material: { type: String, trim: true, default: "" },

    // También aporte de @Ppitaghage. Se unifica en un solo campo (ella proponía
    // "descuento" + "valor del descuento"): porcentaje 0-100 aplicado al precio.
    // Alimenta la columna `descuento` de FACT_VENTAS en el warehouse.
    descuento: { type: Number, min: 0, max: 100, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("Product", productSchema, "products");
