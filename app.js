const express = require("express");
const db = require("./database");
const app = express();
app.use(express.json({ limit: "32kb" }));

const validId = (value) => /^\d+$/.test(value) && Number(value) > 0;
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const habitById = db.prepare("SELECT * FROM habits WHERE id = ?");
const checkinById = db.prepare("SELECT * FROM checkins WHERE id = ?");
const habitInput = (body, partial = false) => {
  const result = {};
  for (const key of ["name", "description", "cadence"]) {
    if (body[key] === undefined && partial) continue;
    if (body[key] === undefined) return `${key} is required`;
    if (key === "name") {
      if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100) return "name must contain 1 to 100 characters";
      result.name = body.name.trim();
    } else if (key === "description") {
      if (typeof body.description !== "string" || body.description.length > 300) return "description must be at most 300 characters";
      result.description = body.description.trim();
    } else {
      if (!["daily", "weekly"].includes(body.cadence)) return "cadence must be daily or weekly";
      result.cadence = body.cadence;
    }
  }
  return result;
};
const checkinInput = (body, partial = false) => {
  const result = {};
  for (const key of ["date", "note"]) {
    if (body[key] === undefined && partial) continue;
    if (body[key] === undefined) return `${key} is required`;
    if (key === "date") {
      if (!isDate(body.date)) return "date must be a real calendar date in YYYY-MM-DD format";
      result.date = body.date;
    } else {
      if (typeof body.note !== "string" || body.note.length > 500) return "note must be at most 500 characters";
      result.note = body.note.trim();
    }
  }
  return result;
};
const notFound = (res, kind, id) => res.status(404).json({ error: `${kind} ${id} was not found` });

app.get("/health", (_req, res) => {
  db.prepare("SELECT 1").get();
  res.json({ status: "ok", service: "HabitGarden" });
});
app.get("/api/habits", (_req, res) => res.json(db.prepare("SELECT * FROM habits ORDER BY id").all()));
app.post("/api/habits", (req, res) => {
  const data = habitInput(req.body);
  if (typeof data === "string") return res.status(422).json({ error: data });
  const result = db.prepare("INSERT INTO habits(name, description, cadence) VALUES (?, ?, ?)").run(data.name, data.description, data.cadence);
  res.status(201).json(habitById.get(result.lastInsertRowid));
});
app.get("/api/habits/:id", (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "id must be a positive integer" });
  const habit = habitById.get(Number(req.params.id));
  return habit ? res.json(habit) : notFound(res, "Habit", req.params.id);
});
app.put("/api/habits/:id", (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "id must be a positive integer" });
  const data = habitInput(req.body);
  if (typeof data === "string") return res.status(422).json({ error: data });
  const result = db.prepare("UPDATE habits SET name=?, description=?, cadence=? WHERE id=?").run(data.name, data.description, data.cadence, req.params.id);
  return result.changes ? res.json(habitById.get(Number(req.params.id))) : notFound(res, "Habit", req.params.id);
});
app.delete("/api/habits/:id", (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "id must be a positive integer" });
  const result = db.prepare("DELETE FROM habits WHERE id=?").run(req.params.id);
  return result.changes ? res.status(204).end() : notFound(res, "Habit", req.params.id);
});
app.get("/api/habits/:id/check-ins", (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "id must be a positive integer" });
  if (!habitById.get(Number(req.params.id))) return notFound(res, "Habit", req.params.id);
  res.json(db.prepare("SELECT * FROM checkins WHERE habit_id=? ORDER BY date DESC").all(req.params.id));
});
app.post("/api/habits/:id/check-ins", (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "id must be a positive integer" });
  if (!habitById.get(Number(req.params.id))) return notFound(res, "Habit", req.params.id);
  const data = checkinInput(req.body);
  if (typeof data === "string") return res.status(422).json({ error: data });
  try {
    const result = db.prepare("INSERT INTO checkins(habit_id, date, note) VALUES (?, ?, ?)").run(req.params.id, data.date, data.note);
    res.status(201).json(checkinById.get(result.lastInsertRowid));
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") return res.status(409).json({ error: "This habit already has a check-in for that date" });
    throw error;
  }
});
app.get("/api/check-ins/:id", (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "id must be a positive integer" });
  const checkin = checkinById.get(Number(req.params.id));
  return checkin ? res.json(checkin) : notFound(res, "Check-in", req.params.id);
});
app.put("/api/check-ins/:id", (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "id must be a positive integer" });
  const data = checkinInput(req.body);
  if (typeof data === "string") return res.status(422).json({ error: data });
  try {
    const result = db.prepare("UPDATE checkins SET date=?, note=? WHERE id=?").run(data.date, data.note, req.params.id);
    return result.changes ? res.json(checkinById.get(Number(req.params.id))) : notFound(res, "Check-in", req.params.id);
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") return res.status(409).json({ error: "This habit already has a check-in for that date" });
    throw error;
  }
});
app.delete("/api/check-ins/:id", (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "id must be a positive integer" });
  const result = db.prepare("DELETE FROM checkins WHERE id=?").run(req.params.id);
  return result.changes ? res.status(204).end() : notFound(res, "Check-in", req.params.id);
});
app.get("/api/habits/:id/streak", (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "id must be a positive integer" });
  if (!habitById.get(Number(req.params.id))) return notFound(res, "Habit", req.params.id);
  const dates = new Set(db.prepare("SELECT date FROM checkins WHERE habit_id=?").all(req.params.id).map((row) => row.date));
  const today = new Date().toISOString().slice(0, 10);
  let cursor = new Date(`${dates.has(today) ? today : new Date(Date.now() - 86400000).toISOString().slice(0, 10)}T00:00:00Z`);
  let streak = 0;
  while (dates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  res.json({ habit_id: Number(req.params.id), streak, as_of: today });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Unexpected server error" });
});
module.exports = app;
