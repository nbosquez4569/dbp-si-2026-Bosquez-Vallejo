const express = require("express");
const db = require("../db");
const { verificarToken, permitirRoles } = require("../middleware/auth");
const router = express.Router();

const soloAdmin = [verificarToken, permitirRoles("admin")];

// READ – listar todos (público)
router.get("/", (req, res) => {
  const sql = "SELECT * FROM productos ORDER BY id DESC";
  db.all(sql, [], (error, filas) => {
    if (error) {
      return res.status(500).json({
        mensaje: "Error al consultar",
      });
    }
    res.json(filas);
  });
});
// READ – uno por id
router.get("/:id", (req, res) => {
  const sql = "SELECT * FROM productos WHERE id = ?";
  db.get(sql, [req.params.id], (error, fila) => {
    if (error) {
      return res.status(500).json({
        mensaje: "Error al consultar",
      });
    }
    if (!fila) {
      return res.status(404).json({
        mensaje: "No encontrado",
      });
    }
    res.json(fila);
  });
});
// CREATE (solo admin)
router.post("/", soloAdmin, (req, res) => {
  const { nombre, descripcion, precio } = req.body;
  if (!nombre || precio === undefined) {
    return res.status(400).json({
      mensaje: "Nombre y precio son obligatorios",
    });
  }
  const sql = `INSERT INTO productos
(nombre, descripcion, precio) VALUES (?, ?, ?)`;
  db.run(sql, [nombre, descripcion ?? null, precio], function (error) {
    if (error) {
      return res.status(500).json({
        mensaje: "Error al guardar",
      });
    }
    res.status(201).json({ id: this.lastID, nombre, precio });
  });
});
// UPDATE (solo admin)
router.put("/:id", soloAdmin, (req, res) => {
  const { nombre, descripcion, precio } = req.body;
  if (!nombre || precio === undefined) {
    return res.status(400).json({
      mensaje: "Nombre y precio son obligatorios",
    });
  }
  const sql = `UPDATE productos
SET nombre = ?, descripcion = ?, precio = ? WHERE id = ?`;
  const datos = [nombre, descripcion ?? null, precio, req.params.id];
  db.run(sql, datos, function (error) {
    if (error)
      return res.status(500).json({
        mensaje: "Error",
      });
    if (this.changes === 0) {
      return res.status(404).json({
        mensaje: "No encontrado",
      });
    }
    res.json({ mensaje: "Producto actualizado" });
  });
});
// DELETE (solo admin)
router.delete("/:id", soloAdmin, (req, res) => {
  const sql = "DELETE FROM productos WHERE id = ?";
  db.run(sql, [req.params.id], function (error) {
    if (error) {
      return res.status(500).json({
        mensaje: "Error al eliminar",
      });
    }
    if (this.changes === 0) {
      return res.status(404).json({
        mensaje: "No encontrado",
      });
    }
    res.json({ mensaje: "Producto eliminado" });
  });
});
module.exports = router;