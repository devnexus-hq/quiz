import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addDoc, collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/Navbar";
import "../../styles/dashboard.css";
import "../../styles/quiz-builder.css";

const MAX_QUESTIONS = 30;
const LETTERS = ["A", "B", "C", "D"];

function blankQuestion() {
  return { question: "", choices: ["", "", "", ""], correctIndex: 0 };
}

export default function CreateQuiz() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState([blankQuestion()]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function updateQuestion(index, patch) {
    setQuestions((qs) => qs.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }

  function updateChoice(qIndex, cIndex, value) {
    setQuestions((qs) =>
      qs.map((q, i) => {
        if (i !== qIndex) return q;
        const choices = [...q.choices];
        choices[cIndex] = value;
        return { ...q, choices };
      })
    );
  }

  function addQuestion() {
    if (questions.length >= MAX_QUESTIONS) return;
    setQuestions((qs) => [...qs, blankQuestion()]);
  }

  function removeQuestion(index) {
    setQuestions((qs) => qs.filter((_, i) => i !== index));
  }

  function validate() {
    if (!title.trim()) return "Give the quiz a title.";
    if (questions.length === 0) return "Add at least one question.";
    for (const [i, q] of questions.entries()) {
      if (!q.question.trim()) return `Item ${i + 1} is missing a question.`;
      if (q.choices.some((c) => !c.trim())) return `Item ${i + 1} needs all four choices filled in.`;
    }
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setBusy(true);
    try {
      // Strip correct answers out before this ever touches the collection
      // students read from — they only ever see the question and choices.
      const publicQuestions = questions.map(({ question, choices }) => ({ question, choices }));
      const correctIndexes = questions.map((q) => q.correctIndex);

      const quizRef = await addDoc(collection(db, "quizzes"), {
        title: title.trim(),
        description: description.trim(),
        questions: publicQuestions,
        isPublished: false,
        createdBy: currentUser.uid,
        createdAt: serverTimestamp(),
      });

      // Correct answers live in a separate collection only the admin role
      // can read — see firestore.rules.
      await setDoc(doc(db, "answerKeys", quizRef.id), { correctIndexes });

      navigate("/admin");
    } catch (err) {
      setError("Couldn't save the quiz. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <Navbar />
      <div className="container dash">
        <div className="dash-header">
          <div>
            <p className="eyebrow">Admin</p>
            <h1>Create quiz</h1>
          </div>
          <span className="ink-soft">
            {questions.length}/{MAX_QUESTIONS} items
          </span>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="card quiz-meta-card">
            <div className="field">
              <label htmlFor="title">Quiz title</label>
              <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="description">Description (optional)</label>
              <textarea
                id="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          {questions.map((q, qIndex) => (
            <div className="card question-card" key={qIndex}>
              <div className="question-card-head">
                <span className="question-number">Item {qIndex + 1}</span>
                {questions.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={() => removeQuestion(qIndex)}
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="field">
                <label>Question</label>
                <textarea
                  rows={2}
                  value={q.question}
                  onChange={(e) => updateQuestion(qIndex, { question: e.target.value })}
                  required
                />
              </div>

              <div className="choices-grid">
                {LETTERS.map((letter, cIndex) => (
                  <label
                    key={letter}
                    className={`choice-input ${q.correctIndex === cIndex ? "choice-correct" : ""}`}
                  >
                    <span className="choice-bubble">{letter}</span>
                    <input
                      type="text"
                      placeholder={`Choice ${letter}`}
                      value={q.choices[cIndex]}
                      onChange={(e) => updateChoice(qIndex, cIndex, e.target.value)}
                      required
                    />
                    <span className="choice-correct-toggle">
                      <input
                        type="radio"
                        name={`correct-${qIndex}`}
                        checked={q.correctIndex === cIndex}
                        onChange={() => updateQuestion(qIndex, { correctIndex: cIndex })}
                      />
                      correct
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          <div className="quiz-builder-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={addQuestion}
              disabled={questions.length >= MAX_QUESTIONS}
            >
              + Add item
            </button>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save quiz"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
