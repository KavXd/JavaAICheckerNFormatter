// index.js
const express = require('express');
const path = require('path');
const OpenAI = require('openai');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
require('dotenv').config();

const app = express();
const PORT = 3000;

// --- OpenAI setup ---
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// --- Middleware ---
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// --- Serve index.html ---
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// --- API: AI Code Checker ---
app.post('/api/check', async (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'No code provided' });

  try {
    const prompt = `Check the following Java code for errors and provide detailed feedback:\n\n${code}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0,
    });

    const result = completion.choices[0].message.content;
    res.json({ result });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'AI error checking failed' });
  }
});

// --- API: Java Formatter ---
// Path to Google Java Format JAR
const gjfJar = path.join(__dirname, '..', 'backend', 'lib', 'google-java-format-1.28.0-all-deps.jar');

// Path to java.exe
const javaPath = "C:\\Program Files\\Common Files\\Oracle\\Java\\javapath\\java.exe";



app.post('/api/format', (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ result: "No code provided" });

  try {
    const proc = spawn(javaPath, ['-jar', gjfJar, '-']);

    let output = "";
    let error = "";

    proc.stdout.on('data', (data) => output += data.toString());
    proc.stderr.on('data', (data) => error += data.toString());

    proc.on('close', (exitCode) => {
      console.log("Formatter exit code:", exitCode);
      console.log("Formatter stdout:", output);
      console.log("Formatter stderr:", error);

      if (exitCode === 0) {
        res.json({ result: output.trim() });
      } else {
        res.status(500).json({ result: "Formatter error: " + error });
      }
    });

    proc.stdin.write(code);
    proc.stdin.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ result: "Exception: " + err.message });
  }
});

// --- Start server ---
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
