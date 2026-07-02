const express = require('express');
const { v4: uuidv4 } = require('uuid');
const yup = require('yup');
const db = require('../db/database');

const router = express.Router();

const todoSchema = yup.object({
  title: yup.string().trim().required('Title is required'),
  description: yup.string().trim().optional(),
  dueDate: yup.string().trim().optional().nullable(),
  priority: yup.string().oneOf(['Low', 'Medium', 'High']).default('Medium'),
});

// GET /api/todos — return all todos, newest first
router.get('/', (req, res) => {
  const todos = db.prepare('SELECT * FROM todos ORDER BY createdAt DESC').all();
  const mapped = todos.map((t) => ({ ...t, completed: t.completed === 1 }));
  res.json(mapped);
});

// GET /api/todos/:id
router.get('/:id', (req, res) => {
  const todo = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
  if (!todo) return res.status(404).json({ error: 'Todo not found' });
  res.json({ ...todo, completed: todo.completed === 1 });
});

// POST /api/todos
router.post('/', async (req, res) => {
  try {
    const data = await todoSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
    const todo = {
      id: uuidv4(),
      title: data.title,
      description: data.description || null,
      completed: 0,
      createdAt: new Date().toISOString(),
      dueDate: data.dueDate || null,
      priority: data.priority || 'Medium',
    };
    db.prepare('INSERT INTO todos (id, title, description, completed, createdAt, dueDate, priority) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      todo.id, todo.title, todo.description, todo.completed, todo.createdAt, todo.dueDate, todo.priority
    );
    res.status(201).json({ ...todo, completed: false });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.errors });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/todos/:id
router.put('/:id', async (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Todo not found' });

    const data = await todoSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
    db.prepare('UPDATE todos SET title = ?, description = ?, dueDate = ?, priority = ? WHERE id = ?').run(
      data.title, data.description || null, data.dueDate || null, data.priority || 'Medium', req.params.id
    );
    const updated = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
    res.json({ ...updated, completed: updated.completed === 1 });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.errors });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/todos/:id — toggle completed
router.patch('/:id', (req, res) => {
  const todo = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
  if (!todo) return res.status(404).json({ error: 'Todo not found' });

  const newCompleted = typeof req.body.completed === 'boolean' ? (req.body.completed ? 1 : 0) : (todo.completed === 1 ? 0 : 1);
  db.prepare('UPDATE todos SET completed = ? WHERE id = ?').run(newCompleted, req.params.id);
  const updated = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
  res.json({ ...updated, completed: updated.completed === 1 });
});

// DELETE /api/todos/:id
router.delete('/:id', (req, res) => {
  const todo = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
  if (!todo) return res.status(404).json({ error: 'Todo not found' });

  db.prepare('DELETE FROM todos WHERE id = ?').run(req.params.id);
  res.json({ message: 'Todo deleted successfully' });
});

module.exports = router;
