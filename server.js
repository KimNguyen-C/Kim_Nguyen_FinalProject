require("dotenv").config();
const twilio = require("twilio");
const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Connect SQLite database
const db = new sqlite3.Database("./database.sqlite", (err) => {
  if (err) {
    console.error("Database connection error:", err.message);
  } else {
    console.log("Connected to SQLite database.");
  }
});

// Create tasks table if it does not exist
db.run(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT,
    dueDate TEXT,
    notes TEXT,
    completed INTEGER DEFAULT 0
  )
`);

// Homepage route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// READ all tasks
app.get("/api/tasks", (req, res) => {
  db.all("SELECT * FROM tasks ORDER BY id DESC", [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json(rows);
  });
});

// CREATE a task
app.post("/api/tasks", (req, res) => {
  const { title, category, dueDate, notes, completed } = req.body;
  const completedValue = completed ? 1 : 0;

  if (!title) {
    return res.status(400).json({ error: "Task title is required." });
  }

  const sql = `
    INSERT INTO tasks (title, category, dueDate, notes, completed)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(sql, [title, category, dueDate, notes, completedValue], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({
      id: this.lastID,
      title,
      category,
      dueDate,
      notes,
      completed: completedValue
    });
  });
});

// UPDATE task completion
app.put("/api/tasks/:id", (req, res) => {
  const { completed } = req.body;
  const { id } = req.params;

  const sql = "UPDATE tasks SET completed = ? WHERE id = ?";

  db.run(sql, [completed ? 1 : 0, id], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({
      message: "Task updated successfully.",
      id,
      completed: completed ? 1 : 0
    });
  });
});

// DELETE a task
app.delete("/api/tasks/:id", (req, res) => {
  const { id } = req.params;

  db.run("DELETE FROM tasks WHERE id = ?", [id], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({
      message: "Task deleted successfully.",
      id
    });
  });
});
// post route to send SMS
app.post("/api/send-sms", async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;

    if (!phoneNumber || !message) {
      return res.status(400).json({ error: "Missing phone number or message" });
    }

    const result = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phoneNumber
    });

    res.json({ success: true, sid: result.sid });
  } catch (error) {
    console.error('Twilio error:', error);
    res.status(500).json({
      error: error.message || "SMS failed. Check Twilio credentials and verified phone number."
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});