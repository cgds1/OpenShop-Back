import "dotenv/config";

import mongoose from "mongoose";

import connectDB from "./src/db.js";
import Category from "./src/models/Category.model.js";
import Product from "./src/models/Product.model.js";
import User from "./src/models/User.model.js";
import Order from "./src/models/Order.model.js";
import { hashPassword } from "./src/utils/password.js";

// Puebla MongoDB con datos de prueba realistas.
// Limpia las colecciones antes de insertar, así se puede re-correr sin duplicar.
//
//   node seed.js

const redondear = (n) => Math.round(n * 100) / 100;

const CATEGORIAS = [
  { nombre: "Ropa", descripcion: "Prendas de vestir para hombre y mujer" },
  { nombre: "Electrónica", descripcion: "Dispositivos y accesorios tecnológicos" },
  { nombre: "Hogar", descripcion: "Artículos para la casa y la cocina" },
  { nombre: "Accesorios", descripcion: "Complementos, bolsos y relojes" },
];

// Los productos referencian su categoría por nombre; el seed resuelve el id.
const PRODUCTOS = [
  // Ropa
  { categoria: "Ropa", nombre: "Camiseta básica de algodón", descripcion: "Unisex, cuello redondo, algodón 100%.", precio: 19.99, stock: 120, marca: "OpenBrand", talla: "M", color: "Negro", material: "Algodón", descuento: 0 },
  { categoria: "Ropa", nombre: "Jeans slim fit", descripcion: "Corte ajustado, tiro medio, denim elástico.", precio: 49.9, stock: 60, marca: "DenimCo", talla: "32", color: "Azul", material: "Denim", descuento: 10 },
  { categoria: "Ropa", nombre: "Sudadera con capucha", descripcion: "Interior afelpado, bolsillo canguro.", precio: 39.5, stock: 45, marca: "OpenBrand", talla: "L", color: "Gris", material: "Algodón poliéster", descuento: 0 },
  { categoria: "Ropa", nombre: "Vestido de verano floral", descripcion: "Tela ligera, tirantes ajustables.", precio: 34.99, stock: 38, marca: "Solstice", talla: "S", color: "Estampado", material: "Viscosa", descuento: 15 },
  { categoria: "Ropa", nombre: "Chaqueta impermeable", descripcion: "Cortavientos con capucha plegable.", precio: 74.0, stock: 25, marca: "NorthPeak", talla: "M", color: "Verde oliva", material: "Nylon", descuento: 0 },

  // Electrónica
  { categoria: "Electrónica", nombre: "Audífonos Bluetooth", descripcion: "Cancelación de ruido, 30 h de batería.", precio: 89.99, stock: 40, marca: "SoundWave", color: "Negro", descuento: 20 },
  { categoria: "Electrónica", nombre: "Teclado mecánico RGB", descripcion: "Switches rojos, retroiluminación configurable.", precio: 65.5, stock: 30, marca: "KeyForge", color: "Negro", descuento: 0 },
  { categoria: "Electrónica", nombre: "Mouse inalámbrico ergonómico", descripcion: "Sensor de 16000 DPI, silencioso.", precio: 29.99, stock: 75, marca: "KeyForge", color: "Gris", descuento: 5 },
  { categoria: "Electrónica", nombre: "Power bank 20000 mAh", descripcion: "Carga rápida, dos puertos USB-C.", precio: 42.0, stock: 55, marca: "VoltMax", color: "Blanco", descuento: 0 },
  { categoria: "Electrónica", nombre: "Monitor 24\" Full HD", descripcion: "Panel IPS, 75 Hz, HDMI y VGA.", precio: 159.0, stock: 18, marca: "ClearView", color: "Negro", descuento: 10 },

  // Hogar
  { categoria: "Hogar", nombre: "Juego de sábanas king", descripcion: "Microfibra suave, incluye 2 fundas.", precio: 55.0, stock: 32, marca: "CasaBella", color: "Beige", material: "Microfibra", descuento: 0 },
  { categoria: "Hogar", nombre: "Cafetera de goteo 12 tazas", descripcion: "Jarra de vidrio y filtro reutilizable.", precio: 68.9, stock: 22, marca: "MorningBrew", color: "Acero", descuento: 0 },
  { categoria: "Hogar", nombre: "Set de sartenes antiadherentes", descripcion: "Tres piezas, aptas para inducción.", precio: 79.99, stock: 20, marca: "ChefLine", material: "Aluminio", descuento: 25 },
  { categoria: "Hogar", nombre: "Lámpara de escritorio LED", descripcion: "Brazo articulado y tres temperaturas de luz.", precio: 27.5, stock: 48, marca: "LumenHome", color: "Blanco", descuento: 0 },

  // Accesorios
  { categoria: "Accesorios", nombre: "Mochila antirrobo", descripcion: "Compartimento para laptop de 15\" y puerto USB.", precio: 58.0, stock: 35, marca: "UrbanCarry", color: "Negro", material: "Poliéster", descuento: 10 },
  { categoria: "Accesorios", nombre: "Reloj analógico clásico", descripcion: "Correa de cuero, resistente al agua.", precio: 95.0, stock: 15, marca: "Chrono", color: "Marrón", material: "Cuero", descuento: 0 },
  { categoria: "Accesorios", nombre: "Gafas de sol polarizadas", descripcion: "Protección UV400, montura ligera.", precio: 32.99, stock: 50, marca: "SunGuard", color: "Negro", descuento: 0 },
];

const USUARIOS = [
  { nombre: "Ana Torres", email: "ana.torres@example.com", ciudad: "Barquisimeto", pais: "Venezuela", telefono: "+58 414 1234567" },
  { nombre: "Luis Herrera", email: "luis.herrera@example.com", ciudad: "Caracas", pais: "Venezuela", telefono: "+58 412 7654321" },
  { nombre: "María Gómez", email: "maria.gomez@example.com", ciudad: "Bogotá", pais: "Colombia" },
  { nombre: "Diego Salas", email: "diego.salas@example.com", ciudad: "Lima", pais: "Perú" },
  { nombre: "Sofía Rivas", email: "sofia.rivas@example.com", ciudad: "Ciudad de México", pais: "México", telefono: "+52 55 12345678" },
];

// Cada orden: índice del usuario + lista de [índice de producto, cantidad].
// Las fechas se reparten en meses distintos para que el warehouse tenga variedad temporal.
const ORDENES = [
  { usuario: 0, items: [[0, 2], [6, 1]], estado: "completado", fecha: "2026-03-04" },
  { usuario: 1, items: [[5, 1]], estado: "completado", fecha: "2026-03-19" },
  { usuario: 2, items: [[1, 1], [15, 1]], estado: "completado", fecha: "2026-04-02" },
  { usuario: 0, items: [[12, 1], [13, 2]], estado: "completado", fecha: "2026-04-21" },
  { usuario: 3, items: [[9, 1]], estado: "pendiente", fecha: "2026-05-07" },
  { usuario: 4, items: [[2, 1], [16, 2]], estado: "completado", fecha: "2026-05-23" },
  { usuario: 1, items: [[7, 3]], estado: "cancelado", fecha: "2026-06-01" },
  { usuario: 2, items: [[10, 1], [11, 1]], estado: "completado", fecha: "2026-06-14" },
  { usuario: 4, items: [[3, 2], [14, 1]], estado: "pendiente", fecha: "2026-07-02" },
  { usuario: 3, items: [[4, 1], [8, 1], [0, 3]], estado: "completado", fecha: "2026-07-15" },
];

async function seed() {
  await connectDB();

  // Limpiar para poder re-correr el seed sin duplicar.
  await Promise.all([
    Order.deleteMany({}),
    Product.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({}),
  ]);
  console.log("· Colecciones limpiadas");

  const categorias = await Category.insertMany(CATEGORIAS);
  const categoriaPorNombre = new Map(categorias.map((c) => [c.nombre, c.id]));
  console.log(`· ${categorias.length} categorías insertadas`);

  const productos = await Product.insertMany(
    PRODUCTOS.map(({ categoria, ...datos }) => ({
      ...datos,
      imagen_url: `https://picsum.photos/seed/${encodeURIComponent(datos.nombre)}/600/600`,
      categoria_id: categoriaPorNombre.get(categoria),
    }))
  );
  console.log(`· ${productos.length} productos insertados`);

  const usuarios = await User.insertMany(
    USUARIOS.map((u) => ({ ...u, password_hash: hashPassword("openshop123") }))
  );
  console.log(`· ${usuarios.length} usuarios insertados`);

  // Las órdenes se arman con la misma lógica que POST /orders: el precio unitario
  // es el precio del producto con su descuento aplicado, y el total se calcula aquí.
  const ordenes = await Order.insertMany(
    ORDENES.map((orden) => {
      const items = orden.items.map(([indice, cantidad]) => {
        const producto = productos[indice];
        return {
          producto_id: producto.id,
          nombre: producto.nombre,
          cantidad,
          precio_unitario: redondear(producto.precio * (1 - producto.descuento / 100)),
        };
      });

      const total = redondear(
        items.reduce((suma, i) => suma + i.cantidad * i.precio_unitario, 0)
      );

      return {
        usuario_id: usuarios[orden.usuario].id,
        items,
        total,
        estado: orden.estado,
        createdAt: new Date(orden.fecha),
      };
    })
  );
  console.log(`· ${ordenes.length} órdenes insertadas`);

  const totalItems = ordenes.reduce((n, o) => n + o.items.length, 0);
  console.log(
    `\n✓ Seed completado: ${categorias.length} categorías, ${productos.length} productos, ` +
      `${usuarios.length} usuarios, ${ordenes.length} órdenes (${totalItems} líneas de venta).`
  );

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("✗ Error al poblar la base:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});
