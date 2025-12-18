import { useState } from "react";
import { fetchInterviewQuestions, evaluateInterviewAnswer } from "../api";

const ROLE_OPTIONS = [
  { key: "full_stack_developer", label: "Full Stack Developer" },
  { key: "backend_developer", label: "Backend Developer" },
  { key: "frontend_developer", label: "Frontend Developer" },
  { key: "data_scientist", label: "Data Scientist" },
  { key: "ml_engineer", label: "ML Engineer" },
];


const TYPE_OPTIONS = [
  { key: "technical", label: "Technical" },
  { key: "behavioral", label: "Behavioral (HR)" },
];

export default function InterviewCoachPage() {
  const [role, setRole] = useState("full_stack_developer");
  const [interviewType, setInterviewType] = useState("technical");

  const [questions, setQuestions] = useState([]);
  const [currentQuestionId, setCurrentQuestionId] = useState("");
  const [currentQuestionText, setCurrentQuestionText] = useState("");

  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState(null);

  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadingEvaluation, setLoadingEvaluation] = useState(false);
  const [error, setError] = useState("");

  async function handleLoadQuestions() {
    setError("");
    setEvaluation(null);
    setAnswer("");
    setCurrentQuestionId("");
    setCurrentQuestionText("");
    setLoadingQuestions(true);
    try {
      const data = await fetchInterviewQuestions(role, interviewType);
      setQuestions(data.questions || []);
      if (data.questions && data.questions.length > 0) {
        const q = data.questions[0];
        setCurrentQuestionId(q.id);
        setCurrentQuestionText(q.question);
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load questions");
    } finally {
      setLoadingQuestions(false);
    }
  }

  function handleChangeQuestion(qid) {
    const q = questions.find((q) => q.id === qid);
    if (!q) return;
    setCurrentQuestionId(q.id);
    setCurrentQuestionText(q.question);
    setAnswer("");
    setEvaluation(null);
  }

  async function handleEvaluate() {
    setError("");
    if (!currentQuestionId) {
      setError("Please load questions first.");
      return;
    }
    if (!answer.trim()) {
      setError("Please write your answer before evaluating.");
      return;
    }

    try {
      setLoadingEvaluation(true);
      const data = await evaluateInterviewAnswer({
        role,
        interview_type: interviewType,
        question_id: currentQuestionId,
        answer,
      });
      setEvaluation(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to evaluate answer");
    } finally {
      setLoadingEvaluation(false);
    }
  }

  return (
    <div style={{ maxWidth: "800px" }}>
      <h2>AI Interview Coach</h2>

      <div style={{ display: "flex", gap: "12px", marginBottom: "12px" }}>
        <div>
          <label>
            Target Role:{" "}
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <label>
            Interview Type:{" "}
            <select
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value)}
            >
              {TYPE_OPTIONS.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button onClick={handleLoadQuestions} disabled={loadingQuestions}>
          {loadingQuestions ? "Loading..." : "Load Questions"}
        </button>
      </div>

      {questions.length > 0 && (
        <div style={{ marginBottom: "12px" }}>
          <label>
            Question:
            <select
              value={currentQuestionId}
              onChange={(e) => handleChangeQuestion(e.target.value)}
              style={{ marginLeft: "8px" }}
            >
              {questions.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.question.slice(0, 50)}...
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {currentQuestionText && (
        <div style={{ marginBottom: "12px" }}>
          <p>
            <strong>Current Question:</strong> {currentQuestionText}
          </p>
        </div>
      )}

      <div>
        <label>
          Your Answer:
          <textarea
            rows={6}
            style={{ width: "100%", marginTop: "4px" }}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Type your answer here as if you are in a real interview..."
          />
        </label>
      </div>

      <button
        onClick={handleEvaluate}
        disabled={loadingEvaluation}
        style={{ marginTop: "8px" }}
      >
        {loadingEvaluation ? "Evaluating..." : "Evaluate Answer"}
      </button>

      {error && <p style={{ color: "red", marginTop: "8px" }}>{error}</p>}

      {evaluation && (
        <div
          style={{
            marginTop: "16px",
            padding: "12px",
            border: "1px solid #ccc",
            borderRadius: "4px",
          }}
        >
          <h3>Feedback</h3>
          <p>
            <strong>Score:</strong> {evaluation.score} / 10
          </p>
          <p>
            <strong>Keyword Coverage:</strong>{" "}
            {evaluation.keyword_coverage}%
          </p>
          <p>
            <strong>Length Score:</strong> {evaluation.length_score}%
          </p>
          <p>
            <strong>Word Count:</strong> {evaluation.word_count}
          </p>
          <p style={{ marginTop: "8px" }}>{evaluation.feedback}</p>

          {evaluation.missing_keywords &&
            evaluation.missing_keywords.length > 0 && (
              <p>
                <strong>Missing concepts:</strong>{" "}
                {evaluation.missing_keywords.join(", ")}
              </p>
            )}

          {evaluation.suggested_points &&
            evaluation.suggested_points.length > 0 && (
              <div style={{ marginTop: "8px" }}>
                <strong>Suggested points to mention:</strong>
                <ul>
                  {evaluation.suggested_points.map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
        </div>
      )}
    </div>
  );
}
