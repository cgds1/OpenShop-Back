import mongoose from "mongoose";

const CategorySchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true, unique: true },
    descripcion: { type: String, trim: true, default: "" },
  },
  { versionKey: false }
);

export default mongoose.model("Category", CategorySchema, "categories");
