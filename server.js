require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/quizapp';

// Middleware
const corsOptions = process.env.CORS_ORIGIN
  ? { origin: process.env.CORS_ORIGIN.split(',').map((o) => o.trim()) }
  : {};
app.use(cors(corsOptions));
app.use(express.json());

// MongoDB Connection
mongoose
  .connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log('Connected to MongoDB database.');
  })
  .catch((err) => {
    console.error('Error connecting to MongoDB:', err.message);
  });

// Mongoose Schemas & Models
const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: { type: [String], required: true },
  answer: { type: String, required: true },
  timeLimit: { type: Number, default: null },
  justification: { type: String, default: '' }
});

const scoreSchema = new mongoose.Schema({
  score: { type: Number, required: true },
  total: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now }
});

const Question = mongoose.model('Question', questionSchema);
const Score = mongoose.model('Score', scoreSchema);

/**
 * Extract and parse a JSON array from an LLM text response.
 */
function parseAIQuestionArray(text) {
  let jsonStr = text;
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (match) {
    jsonStr = match[1].trim();
  } else {
    const start = text.indexOf('[');
    const end = text.lastIndexOf(']');
    if (start !== -1 && end !== -1) {
      jsonStr = text.slice(start, end + 1);
    }
  }

  const parsed = JSON.parse(jsonStr);
  if (!Array.isArray(parsed)) {
    throw new Error('AI response is not a JSON array.');
  }
  return parsed;
}

// Health check endpoint for deployment platforms
app.get('/api/health', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    database: dbStates[mongoose.connection.readyState] || 'unknown'
  });
});

// GET all questions
app.get('/api/questions', async (req, res) => {
  try {
    const questions = await Question.find();
    const formattedQuestions = questions.map((q) => ({
      id: q._id,
      question: q.question,
      options: q.options,
      answer: q.answer,
      timeLimit: q.timeLimit,
      justification: q.justification
    }));
    res.json(formattedQuestions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST a new question
app.post('/api/questions', async (req, res) => {
  const { question, options, answer, timeLimit, justification } = req.body;

  if (!question || !Array.isArray(options) || options.length !== 4 || !answer) {
    return res.status(400).json({ error: 'Invalid question format.' });
  }

  try {
    const newQuestion = new Question({
      question,
      options,
      answer: String(answer),
      timeLimit: timeLimit || null,
      justification: justification || ''
    });
    const savedQuestion = await newQuestion.save();
    res.status(201).json({
      id: savedQuestion._id,
      question: savedQuestion.question,
      options: savedQuestion.options,
      answer: savedQuestion.answer,
      timeLimit: savedQuestion.timeLimit,
      justification: savedQuestion.justification
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a question
app.delete('/api/questions/:id', async (req, res) => {
  try {
    const deleted = await Question.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Question not found.' });
    }
    res.json({ message: 'Question deleted.', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST generate quiz via Groq AI
app.post('/api/ai/generate-quiz', async (req, res) => {
  const { topic, count, difficulty } = req.body;

  if (!topic || !count) {
    return res.status(400).json({ error: 'Topic and count are required.' });
  }
  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: 'Groq API key not configured.' });
  }

  const prompt = `Generate exactly ${count} multiple choice questions about "${topic}" at ${difficulty || 'medium'} difficulty.

STRICT RULES:
- Return ONLY a valid JSON array
- Do NOT include explanations outside JSON
- Each question must have:
  - question (string)
  - options (array of 4 strings)
  - answer ("1", "2", "3", or "4")

Example:
[{"question":"What is 2+2?","options":["3","4","5","6"],"answer":"2"}]`;

  try {
    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const text = response?.data?.choices?.[0]?.message?.content;
    if (!text) {
      console.error('Invalid AI response:', response.data);
      return res.status(500).json({ error: 'No valid response from AI.' });
    }

    const questions = parseAIQuestionArray(text);
    res.json({ questions });
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: 'AI generation failed.' });
  }
});

// POST generate self-practice questions via Gemini AI
app.post('/api/ai/practice-questions', async (req, res) => {
  const { subject, difficulty, count } = req.body;

  if (!subject) {
    return res.status(400).json({ error: 'Subject is required.' });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      error: 'Gemini API key not configured. Set the GEMINI_API_KEY environment variable.'
    });
  }

  const diff = difficulty || 'easy';
  const numQuestions = count || 1;
  const difficultyGuide = {
    easy: 'basic recall and fundamental concepts. Questions should be straightforward with clear answers.',
    medium: 'application and understanding. Questions should require some reasoning or connecting concepts.',
    hard: 'analysis, evaluation, and complex problem-solving. Questions should be challenging and require deep understanding.'
  };

  const prompt = `Generate exactly ${numQuestions} multiple choice self-practice question(s) about "${subject}" at ${diff} difficulty level.

Difficulty guide: ${difficultyGuide[diff] || difficultyGuide.easy}

Return ONLY a valid JSON array with no extra text. Each object must have:
- "question": the question text
- "options": array of exactly 4 option strings
- "answer": the 1-based index of the correct option as a string ("1", "2", "3", or "4")
- "justification": a clear explanation of why the answer is correct (2-3 sentences)`;

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.8, maxOutputTokens: 2048 }
      },
      { headers: { 'Content-Type': 'application/json' } }
    );

    const textContent = response?.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textContent) {
      return res.status(500).json({ error: 'No content returned from AI.' });
    }

    const questions = parseAIQuestionArray(textContent);
    res.json({ questions });
  } catch (err) {
    console.error('Practice question generation error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to generate practice question.' });
  }
});

// POST a score
app.post('/api/scores', async (req, res) => {
  const { score, total } = req.body;
  if (score === undefined || total === undefined) {
    return res.status(400).json({ error: 'Invalid score format.' });
  }

  try {
    const newScore = new Score({ score, total });
    const savedScore = await newScore.save();
    res.status(201).json({
      id: savedScore._id,
      score: savedScore.score,
      total: savedScore.total
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all scores
app.get('/api/scores', async (req, res) => {
  try {
    const scores = await Score.find();
    res.json(scores);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve React production build
const clientBuildPath = path.join(__dirname, 'client', 'build');
if (fs.existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));
}

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  const indexPath = path.join(clientBuildPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  return res.status(200).json({
    status: 'ok',
    message: 'QuizFlow API is running. Run "npm run build" to serve the React frontend.'
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;
