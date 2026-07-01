import mongoose from "mongoose";

// Conexión a MongoDB vía Mongoose. Lee MONGO_URI del entorno (.env).
export default async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("Falta MONGO_URI en el entorno. Copia .env.example a .env.");
  }

  await mongoose.connect(uri);
  console.log(`✓ MongoDB conectado: ${mongoose.connection.name}`);
}
