import mongoose from "mongoose";

// Categoría del catálogo (Ropa, Electrónica, Hogar, ...).
const categorySchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true, unique: true },
  descripcion: { type: String, trim: true, default: "" },
});

export default mongoose.model("Category", categorySchema, "categories");
