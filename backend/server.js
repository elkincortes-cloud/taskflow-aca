const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json());

// Conexión a la base de datos SQLite (crea el archivo taskflow.db automáticamente)
const db = new sqlite3.Database('./taskflow.db', (err) => {
  if (err) {
    console.error('Error al conectar con la base de datos:', err.message);
  } else {
    console.log('Conectado a la base de datos SQLite.');
  }
});

// Habilitar llaves foráneas y crear tablas si no existen
db.serialize(() => {
  db.run('PRAGMA foreign_keys = ON');

  db.run(`
    CREATE TABLE IF NOT EXISTS proyectos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT DEFAULT '',
      fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS tareas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      proyecto_id INTEGER NOT NULL,
      titulo TEXT NOT NULL,
      estado TEXT DEFAULT 'Pendiente',
      prioridad TEXT DEFAULT 'Media',
      FOREIGN KEY (proyecto_id) REFERENCES proyectos(id) ON DELETE CASCADE
    )
  `);
});

// ================= ENDPOINTS: PROYECTOS =================

// GET /api/proyectos - Listar todos los proyectos
app.get('/api/proyectos', (req, res) => {
  db.all('SELECT * FROM proyectos ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(200).json(rows);
  });
});

// GET /api/proyectos/:id - Obtener un proyecto por ID
app.get('/api/proyectos/:id', (req, res) => {
  db.get('SELECT * FROM proyectos WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Proyecto no encontrado' });
    res.status(200).json(row);
  });
});

// POST /api/proyectos - Crear un nuevo proyecto
app.post('/api/proyectos', (req, res) => {
  const { nombre, descripcion = '' } = req.body;
  if (!nombre || nombre.trim() === '') {
    return res.status(400).json({ error: 'El nombre del proyecto es obligatorio' });
  }
  const sql = 'INSERT INTO proyectos (nombre, descripcion) VALUES (?, ?)';
  db.run(sql, [nombre.trim(), descripcion.trim()], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({
      id: this.lastID,
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
    });
  });
});

// PUT /api/proyectos/:id - Actualizar un proyecto
app.put('/api/proyectos/:id', (req, res) => {
  const { nombre, descripcion = '' } = req.body;
  if (!nombre || nombre.trim() === '') {
    return res.status(400).json({ error: 'El nombre del proyecto es obligatorio' });
  }
  const sql = 'UPDATE proyectos SET nombre = ?, descripcion = ? WHERE id = ?';
  db.run(sql, [nombre.trim(), descripcion.trim(), req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Proyecto no encontrado' });
    res.status(200).json({ id: Number(req.params.id), nombre: nombre.trim(), descripcion: descripcion.trim() });
  });
});

// DELETE /api/proyectos/:id - Eliminar un proyecto (y sus tareas)
app.delete('/api/proyectos/:id', (req, res) => {
  db.run('DELETE FROM proyectos WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Proyecto no encontrado' });
    res.status(200).json({ mensaje: 'Proyecto eliminado correctamente' });
  });
});

// ================= ENDPOINTS: TAREAS =================

// GET /api/tareas - Listar tareas (opcional: ?proyecto_id=1)
app.get('/api/tareas', (req, res) => {
  const { proyecto_id } = req.query;
  const sql = proyecto_id
    ? 'SELECT * FROM tareas WHERE proyecto_id = ? ORDER BY id DESC'
    : 'SELECT * FROM tareas ORDER BY id DESC';
  const params = proyecto_id ? [proyecto_id] : [];

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(200).json(rows);
  });
});

// POST /api/tareas - Crear una tarea
app.post('/api/tareas', (req, res) => {
  const { proyecto_id, titulo, estado = 'Pendiente', prioridad = 'Media' } = req.body;
  if (!proyecto_id || !titulo || titulo.trim() === '') {
    return res.status(400).json({ error: 'proyecto_id y titulo son obligatorios' });
  }
  db.get('SELECT id FROM proyectos WHERE id = ?', [proyecto_id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'El proyecto asociado no existe' });

    const sql = 'INSERT INTO tareas (proyecto_id, titulo, estado, prioridad) VALUES (?, ?, ?, ?)';
    db.run(sql, [proyecto_id, titulo.trim(), estado, prioridad], function (err2) {
      if (err2) return res.status(500).json({ error: err2.message });
      res.status(201).json({
        id: this.lastID,
        proyecto_id: Number(proyecto_id),
        titulo: titulo.trim(),
        estado,
        prioridad,
      });
    });
  });
});

// PUT /api/tareas/:id - Actualizar una tarea
app.put('/api/tareas/:id', (req, res) => {
  const { titulo, estado, prioridad } = req.body;
  db.get('SELECT * FROM tareas WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Tarea no encontrada' });

    const nuevoTitulo = titulo !== undefined ? titulo.trim() : row.titulo;
    const nuevoEstado = estado !== undefined ? estado : row.estado;
    const nuevaPrioridad = prioridad !== undefined ? prioridad : row.prioridad;

    if (nuevoTitulo === '') {
      return res.status(400).json({ error: 'El título no puede estar vacío' });
    }

    const sql = 'UPDATE tareas SET titulo = ?, estado = ?, prioridad = ? WHERE id = ?';
    db.run(sql, [nuevoTitulo, nuevoEstado, nuevaPrioridad, req.params.id], function (err2) {
      if (err2) return res.status(500).json({ error: err2.message });
      res.status(200).json({
        id: Number(req.params.id),
        proyecto_id: row.proyecto_id,
        titulo: nuevoTitulo,
        estado: nuevoEstado,
        prioridad: nuevaPrioridad,
      });
    });
  });
});

// DELETE /api/tareas/:id - Eliminar una tarea
app.delete('/api/tareas/:id', (req, res) => {
  db.run('DELETE FROM tareas WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.status(200).json({ mensaje: 'Tarea eliminada correctamente' });
  });
});

// Exportamos app para las pruebas automatizadas (Jest/Supertest)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor TaskFlow corriendo en http://localhost:${PORT}`);
  });
}

module.exports = app;