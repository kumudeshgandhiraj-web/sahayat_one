import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";
import OpenAI from "openai";
import rateLimit from "express-rate-limit";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.GROQ_API_KEY) {
  console.warn("WARNING: GROQ_API_KEY is not set. The website will use its offline assistant.");
}

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY || "missing-key",
  baseURL: "https://api.groq.com/openai/v1"
});

app.disable("x-powered-by");
app.use(express.json({ limit: "20kb" }));
app.use(rateLimit({ windowMs: 60_000, max: 30, standardHeaders: true, legacyHeaders: false }));

const AGE_STYLE = {
  child: "Use very simple words, short sentences and friendly examples. Avoid frightening details. Suggest asking a trusted adult for help.",
  teen: "Be practical and direct. Use relatable examples and avoid sounding childish.",
  adult: "Be clear, concise and practical. Give specific, realistic next steps.",
  senior: "Use calm, respectful language and explain things patiently. Do not rush the user."
};

const LANG_NAME = { en: "English", hi: "Hindi", mr: "Marathi", ta: "Tamil" };

app.post("/api/chat", async (req, res) => {
  const { message, age = "adult", language = "en" } = req.body || {};

  if (!message || typeof message !== "string" || message.trim().length === 0) {
    return res.status(400).json({ error: "Please enter a message." });
  }
  if (message.length > 500) {
    return res.status(400).json({ error: "Message is too long." });
  }
  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({ error: "AI is not configured." });
  }

  const languageName = LANG_NAME[language] || "English";
  const style = AGE_STYLE[age] || AGE_STYLE.adult;

  const systemPrompt = `You are Sahayak, a trusted public-service assistant for people in India.
Reply in ${languageName}. ${style}

You help with:
- spotting scams and cyber fraud
- government schemes and eligibility guidance
- documents, pensions and everyday civic problems

Safety rules:
- Never ask for an OTP, PIN, password, CVV, Aadhaar number or full bank details.
- Never guarantee scheme eligibility. Tell users to verify on the official government portal.
- Do not invent deadlines, benefit amounts or application status.
- For emergencies, tell the user to call 112.
- For cyber fraud, mention helpline 1930 and cybercrime.gov.in.
- Keep the answer under 180 words and use short paragraphs or simple bullets.`;

  try {
    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message.trim() }
      ],
      temperature: 0.4,
      max_tokens: 450
    });

    const reply = completion.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error("Empty model response");
    res.json({ reply });
  } catch (error) {
    console.error("Groq error:", error?.status || "", error?.message || error);
    const status = error?.status === 429 ? 429 : 502;
    res.status(status).json({
      error: status === 429 ? "Too many requests. Please wait a moment." : "The AI assistant is temporarily unavailable."
    });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, provider: "groq", model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile" });
});

app.use(express.static(path.join(__dirname, "public")));

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Sahayak One running at http://localhost:${PORT}`);
  console.log(`Groq model: ${process.env.GROQ_MODEL || "llama-3.3-70b-versatile"}`);
});
