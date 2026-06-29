import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { google } from "googleapis";
import dotenv from "dotenv";
import firebaseConfigJson from "./firebase-applet-config.json";

dotenv.config();

// Initialize Firebase Admin
if (!getApps().length) {
  try {
    initializeApp({
      projectId: process.env.VITE_FIREBASE_PROJECT_ID || firebaseConfigJson.projectId,
    });
  } catch (error) {
    console.error("Firebase Admin initialization error:", error);
  }
}

const db = getFirestore();

// Initialize Gemini with the correct modern constructor options
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API Routes ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // AI Chat Assistant endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, tasks, calendarEvents, timezone } = req.body;

      const prompt = `
        You are ScheduleAI, a high-performance scheduling and productivity assistant.
        Current timezone: ${timezone || "UTC"}
        
        Upcoming Calendar Events:
        ${JSON.stringify(calendarEvents)}
        
        Tasks:
        ${JSON.stringify(tasks)}
        
        User asks: "${message}"
        
        Give a short, helpful response with specific recommendations based on their actual schedule and tasks. Keep it under 3-4 sentences. Be elegant, concise, and professional.
      `;

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      res.json({ text: result.text || "I'm sorry, I couldn't process that request." });
    } catch (error: any) {
      console.error("Chat error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Task optimization endpoint
  app.post("/api/schedule/optimize", async (req, res) => {
    try {
      const { tasks, calendarEvents, workHours, timezone } = req.body;

      const prompt = `
        You are a high-performance scheduling assistant.
        Current timezone: ${timezone}
        Work hours: ${workHours.start} to ${workHours.end}
        
        Upcoming Calendar Events:
        ${JSON.stringify(calendarEvents)}
        
        Tasks to schedule:
        ${JSON.stringify(tasks)}
        
        Goal: Suggest a schedule for today and tomorrow that maximizes productivity, avoids conflicts with existing events, and respects work hours.
        Return a JSON array of objects with task id and recommended scheduledStart and scheduledEnd (ISO strings).
        Be realistic about transition times.
      `;

      // Use the correct modern generateContent method
      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
      
      const text = result.text || "";
      
      // Extract JSON from response (handling potential markdown)
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      const schedule = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

      res.json({ schedule });
    } catch (error: any) {
      console.error("Optimization error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Task management (simple proxy to Firestore for server-side logic if needed)
  app.get("/api/tasks/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const snapshot = await db.collection("tasks").where("userId", "==", userId).get();
      const tasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(tasks);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- Vite Middleware ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
