import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import { Pool } from "pg";

const app = express();
app.use(cors());
app.use(express.json());

const db = new Pool({
  connectionString: process.env.DATABASE_URL
});

const SECRET = process.env.JWT_SECRET;

/* AUTH */
function auth(req, res, next) {
  try {
    const token = req.headers.authorization;
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
}

/* SIMPLE AI LOGIC */
function classify(text) {
  text = text.toLowerCase();
  if (text.includes("sad") || text.includes("anxious")) return "emotional";
  if (text.includes("goal") || text.includes("plan")) return "goal";
  return "general";
}

function insight(type, memory) {
  const emotional = memory.filter(m => m.type === "emotional").length;

  if (type === "emotional") {
    return emotional > 3
      ? "You are repeating emotional patterns."
      : "Tell me more about how you feel.";
  }

  if (type === "goal") return "Break this into steps.";
  return "Tell me more.";
}

/* CHAT ENDPOINT */
app.post("/chat", auth, async (req, res) => {
  const { message } = req.body;
  const userId = req.user.id;

  const type = classify(message);

  await db.query(
    "INSERT INTO memory (user_id, message, type) VALUES ($1,$2,$3)",
    [userId, message, type]
  );

  const mem = await db.query(
    "SELECT * FROM memory WHERE user_id=$1",
    [userId]
  );

  res.json({
    type,
    response: insight(type, mem.rows)
  });
});

/* START */
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`LIFEMIND LIVE on port ${PORT}`);
});
