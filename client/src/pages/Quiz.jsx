import { useEffect, useState } from "react";
import "../styles/style.css";
import axios from "axios";

const BASE_URL = process.env.REACT_APP_API_URL || "";

function Quiz() {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchQuiz() {
      try {
        const res = await axios.get(`${BASE_URL}/api/questions`);
        setQuestions(res.data);
      } catch (err) {
        console.error(err);
        setError("Error loading quiz questions.");
      } finally {
        setLoading(false);
      }
    }
    fetchQuiz();
  }, []);

  const handleSelect = (qIndex, optionIndex) => {
    setAnswers((prev) => ({
      ...prev,
      [qIndex]: optionIndex + 1,
    }));
  };

  const submitQuiz = async () => {
    let scoreCount = 0;

    questions.forEach((q, i) => {
      if (String(answers[i]) === String(q.answer)) {
        scoreCount++;
      }
    });

    setScore(scoreCount);

    try {
      await axios.post(`${BASE_URL}/api/scores`, {
        score: scoreCount,
        total: questions.length,
      });
    } catch (err) {
      console.error("Error saving score", err);
    }
  };

  return (
    <div className="stage quiz-stage">
      <div className="card">
        <div className="card-header">
          <div className="header-title">Quiz</div>
        </div>

        <div className="card-body">
          {loading ? (
            <p>Loading questions...</p>
          ) : error ? (
            <p>{error}</p>
          ) : questions.length === 0 ? (
            <p>No questions available yet.</p>
          ) : (
            <>
              <div className="quiz-scroll">
                {questions.map((q, i) => (
                  <div key={q.id || i} className="question-card">
                    <div className="question-text">
                      {i + 1}. {q.question}
                    </div>

                    {q.options.map((opt, idx) => (
                      <label key={idx} className="option-label">
                        <input
                          type="radio"
                          name={`q${i}`}
                          value={idx + 1}
                          checked={answers[i] === idx + 1}
                          onChange={() => handleSelect(i, idx)}
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                ))}
              </div>

              <button className="btn btn-primary" onClick={submitQuiz}>
                Submit Quiz
              </button>
            </>
          )}

          {score !== null && (
            <div className="score-display">
              <div className="score-big">
                {score}
                <span>/{questions.length}</span>
              </div>
              <div className="score-label">Final Score</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Quiz;
