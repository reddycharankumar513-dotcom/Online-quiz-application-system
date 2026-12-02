# QuizFlow — Online Quiz Application System

A full-stack online quiz application built with **React**, **Node.js / Express**, and **MongoDB**, featuring an Admin Panel (manual question management + AI quiz generation) and a Student Quiz interface with score tracking.

## Project Structure

```text
.
├── server.js          # Express API server & production static frontend host
├── package.json       # Root backend dependencies and build/start scripts
├── client/            # React frontend (Create React App + React Router)
│   ├── public/
│   └── src/
│       ├── pages/     # Login, Admin, Quiz views
│       └── styles/    # Application stylesheets
├── legacy/            # Original static HTML/JS prototypes
├── .env.example       # Environment variable template
├── Dockerfile         # Containerized production build
├── Procfile           # Heroku / PaaS process entry
└── render.yaml        # Render.com Blueprint configuration
```

## Prerequisites

- **Node.js** >= 18
- **MongoDB** (local instance or MongoDB Atlas connection string)
- Optional: **Groq API Key** (`GROQ_API_KEY`) for AI quiz generation, or **Gemini API Key** (`GEMINI_API_KEY`) for practice question generation

## Local Setup & Running

1. **Configure environment variables:**

   ```bash
   cp .env.example .env
   ```

   Update `.env` with your `MONGODB_URI` and `GROQ_API_KEY` (if using AI generation).

2. **Install all dependencies (backend + React client):**

   ```bash
   npm run install:all
   ```

3. **Run in development mode:**

   Start the Express API server (port `3000`):

   ```bash
   npm run dev
   ```

   In a second terminal, start the React development server (proxied to `http://localhost:3000`):

   ```bash
   npm run client
   ```

4. **Run in production mode (single server):**

   ```bash
   npm run build
   npm start
   ```

   Open `http://localhost:3000`.

### Default Demo Credentials

- **Admin:** `admin` / `admin123`
- **User:** `user` / `user123`

## API Endpoints

- `GET /api/health` — Server and MongoDB connection status
- `GET /api/questions` — Fetch all quiz questions
- `POST /api/questions` — Add a new quiz question
- `DELETE /api/questions/:id` — Delete a question by ID
- `POST /api/ai/generate-quiz` — Generate quiz questions using Groq AI (`GROQ_API_KEY`)
- `POST /api/ai/practice-questions` — Generate self-practice questions using Gemini AI (`GEMINI_API_KEY`)
- `GET /api/scores` — Fetch submitted quiz scores
- `POST /api/scores` — Save a quiz score

## Deployment

### Render (Blueprint)

1. Push this repository to GitHub.
2. Create a new Blueprint / Web Service on Render using `render.yaml` (build command: `npm run deploy:build`, start command: `npm start`).
3. Set `MONGODB_URI` (e.g., MongoDB Atlas) and `GROQ_API_KEY` in the Render environment variables.

### Docker

```bash
docker build -t quizflow .
docker run -p 3000:3000 -e MONGODB_URI="your_mongodb_uri" -e GROQ_API_KEY="your_groq_key" quizflow
```
