const express = require("express");
const path = require("path");
const rutasProductos = require("./src/rutas/productos");
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json()); // lee JSON
// sirve el Front
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/productos", rutasProductos); // monta la API
app.use("/api/auth", require("./src/rutas/auth")); // rutas de autenticación
app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});