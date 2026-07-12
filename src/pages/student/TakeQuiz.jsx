import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, where } from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/Navbar";
import "../../styles/dashboard.css";
import "../../styles/quiz-builder.css";
import "../../styles/take-quiz.css";

const LETTERS = ["A", "B", "C", "D"];

export default function TakeQuiz() {
  const { quizId } = useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alreadyDone, setAlreadyDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const existing = await getDocs(
        query(
          collection(db, "results"),
          where("quizId", "==", quizId),
          where("studentId", "==", currentUser.uid)
        )
      );
      if (!existing.empty) {
        setAlreadyDone(true);
        setLoading(false);
        return;
      }

      const snap = await getDoc(doc(db, "quizzes", quizId));
      if (snap.exists()) {
        const data = { id: snap.id, ...snap.data() };
        setQuiz(data);
        setAnswers(new Array(data.questions.length).fill(null));
      }
      setLoading(false);
    }
    load();
  }, [quizId, currentUser]);

  function selectAnswer(qIndex, cIndex) {
    setAnswers((prev) => prev.map((a, i) => (i === qIndex ? cIndex : a)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (answers.some((a) => a === null)) {
      setError("Please answer every item before submitting.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      // No scoring here — this browser never had the correct answers to
      // begin with. The admin's browser grades it (see admin/QuizResults.jsx)
      // using the separate, admin-only answerKeys collection.
      await addDoc(collection(db, "results"), {
        quizId: quiz.id,
        quizTitle: quiz.title,
        studentId: currentUser.uid,
        studentName: currentUser.displayName || "",
        studentEmail: currentUser.email,
        answers,
        score: null,
        total: quiz.questions.length,
        submittedAt: serverTimestamp(),
        gradedAt: null,
      });
      navigate("/student/results");
    } catch (err) {
      setError("Couldn't submit your answers. Please try again.");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="page">
        <Navbar />
        <div className="container dash">
          <p className="ink-soft">Loading…</p>
        </div>
      </div>
    );
  }

  if (alreadyDone) {
    return (
      <div className="page">
        <Navbar />
        <div className="container dash">
          <div className="empty-state card">
            <p>You've already completed this quiz.</p>
            <Link className="btn btn-primary" to="/student/results" style={{ marginTop: 12 }}>
              View your result
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="page">
        <Navbar />
        <div className="container dash">
          <div className="empty-state card">
            <p>This quiz couldn't be found.</p>
          </div>
        </div>
      </div>
    );
  }

  const answeredCount = answers.filter((a) => a !== null).length;

  return (
    <div className="page">
      <Navbar />
      <div className="container dash">
        <div className="dash-header">
          <div>
            <p className="eyebrow">Quiz</p>
            <h1>{quiz.title}</h1>
            {quiz.description && <p className="ink-soft">{quiz.description}</p>}
          </div>
          <span className="ink-soft">
            {answeredCount}/{quiz.questions.length} answered
          </span>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          {quiz.questions.map((q, qIndex) => (
            <div className="card question-card" key={qIndex}>
              <div className="question-card-head">
                <span className="question-number">Item {qIndex + 1}</span>
              </div>
              <p className="take-quiz-question">{q.question}</p>
              <div className="choices-grid">
                {LETTERS.map((letter, cIndex) => (
                  <label
                    key={letter}
                    className={`choice-input take-choice ${
                      answers[qIndex] === cIndex ? "choice-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name={`answer-${qIndex}`}
                      style={{ display: "none" }}
                      checked={answers[qIndex] === cIndex}
                      onChange={() => selectAnswer(qIndex, cIndex)}
                    />
                    <span className="choice-bubble">{letter}</span>
                    <span>{q.choices[cIndex]}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          <div className="quiz-builder-footer" style={{ justifyContent: "flex-end" }}>
            <button className="btn btn-primary" type="submit" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit answers"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
