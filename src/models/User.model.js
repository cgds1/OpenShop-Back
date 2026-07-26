import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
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
    telefono: { type: String, trim: true, default: "" },
  },
  {
    timestamps: true,
    versionKey: false,
    
    toJSON: {
      transform(doc, ret) {
        delete ret.password_hash;
        return ret;
      },
    },
  }
);

export default mongoose.model("User", UserSchema, "users");
