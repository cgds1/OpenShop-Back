import mongoose from "mongoose";

// Un ítem de la orden: el producto comprado, con su cantidad y el precio al que se vendió.
// Se guarda el nombre y el precio como "foto" del momento de la compra: si el producto
// cambia de precio después, la orden histórica no se altera.
const orderItemSchema = new mongoose.Schema(
  {
    producto_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    nombre: { type: String, required: true, trim: true },
    cantidad: { type: Number, required: true, min: 1 },
    precio_unitario: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

// Orden / pedido. El ETL genera una fila de FACT_VENTAS por cada elemento de items[],
// por eso este schema NO se modifica después de esta fase.
//
// Nota: el diagrama E-R de @Ppitaghage modelaba la orden con un solo `ID_Producto`.
// Se corrige a `items[]` porque una orden puede llevar varios productos, y porque el
// warehouse necesita el detalle por producto para poder analizar las ventas.
const orderSchema = new mongoose.Schema(
  {
    usuario_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "La orden debe tener al menos un ítem.",
      },
    },
    total: { type: Number, required: true, min: 0 },
    estado: {
      type: String,
      enum: ["pendiente", "completado", "cancelado"],
      default: "pendiente",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema, "orders");
