const { after, test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const request = require("supertest");
const temp = path.join(__dirname, ".test-data");
fs.rmSync(temp, { recursive: true, force: true });
fs.mkdirSync(temp, { recursive: true });
process.env.DB_PATH = path.join(temp, "habits.db");
const app = require("../app");
const db = require("../database");

after(() => { db.close(); fs.rmSync(temp, { recursive: true, force: true }); });

test("health, habit and check-in CRUD, validation, and streak", async () => {
  assert.deepEqual((await request(app).get("/health")).body, { status: "ok", service: "HabitGarden" });
  assert.equal((await request(app).post("/api/habits").send({ name: " ", description: "", cadence: "daily" })).status, 422);
  const created = await request(app).post("/api/habits").send({ name: "Read", description: "Ten pages", cadence: "daily" });
  assert.equal(created.status, 201);
  const id = created.body.id;
  assert.equal((await request(app).get(`/api/habits/${id}`)).body.name, "Read");
  assert.equal((await request(app).put(`/api/habits/${id}`).send({ name: "Read daily", description: "A chapter", cadence: "daily" })).body.name, "Read daily");
  const day = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const checkin = await request(app).post(`/api/habits/${id}/check-ins`).send({ date: day, note: "Finished" });
  assert.equal(checkin.status, 201);
  const checkId = checkin.body.id;
  assert.equal((await request(app).post(`/api/habits/${id}/check-ins`).send({ date: day, note: "Again" })).status, 409);
  assert.equal((await request(app).get(`/api/habits/${id}/check-ins`)).body.length, 1);
  assert.equal((await request(app).get(`/api/check-ins/${checkId}`)).body.note, "Finished");
  assert.equal((await request(app).put(`/api/check-ins/${checkId}`).send({ date: day, note: "Updated" })).body.note, "Updated");
  assert.equal((await request(app).get(`/api/habits/${id}/streak`)).body.streak, 1);
  assert.equal((await request(app).delete(`/api/check-ins/${checkId}`)).status, 204);
  assert.equal((await request(app).delete(`/api/habits/${id}`)).status, 204);
  assert.equal((await request(app).get(`/api/habits/${id}`)).status, 404);
});
