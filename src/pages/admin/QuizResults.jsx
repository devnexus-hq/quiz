import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../../firebase";
import Navbar from "../../components/Navbar";
import "../../styles/dashboard.css";
import "../../styles/results.css";

export default function QuizResults() {
  const { quizId } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState(false);

  useEffect(() => {
    getDoc(doc(db, "quizzes", quizId)).then((snap) => {
      if (snap.exists()) setQuiz({ id: snap.id, ...snap.data() });
    });
  }, [quizId]);

  useEffect(() => {
    const q = query(
      collection(db, "results"),
      where("quizId", "==", quizId),
      orderBy("submittedAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setResults(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, [quizId]);

  // Grade any ungraded submissions as soon as they're visible. This is the
  // only place the correct answers ever get read — the admin-only
  // answerKeys collection — and the comparison happens here in the admin's
  // browser, never in a student's.
  useEffect(() => {
    const ungraded = results.filter((r) => r.score === null);
    if (ungraded.length === 0) return;

    let cancelled = false;
    async function gradeAll() {
      setGrading(true);
      const keySnap = await getDoc(doc(db, "answerKeys", quizId));
      if (!keySnap.exists() || cancelled) {
        setGrading(false);
        return;
      }
      const { correctIndexes } = keySnap.data();

      await Promise.all(
        ungraded.map((r) => {
          const score = r.answers.reduce(
            (sum, a, i) => sum + (a === correctIndexes[i] ? 1 : 0),
            0
          );
          return updateDoc(doc(db, "results", r.id), { score, gradedAt: serverTimestamp() });
        })
      );
      if (!cancelled) setGrading(false);
    }
    gradeAll();
    return () => {
      cancelled = true;
    };
  }, [results, quizId]);

  const graded = results.filter((r) => r.score !== null);
  const average =
    graded.length > 0
      ? (graded.reduce((sum, r) => sum + r.score / r.total, 0) / graded.length) * 100
      : null;

  return (
    <div className="page">
      <Navbar />
      <div className="container dash">
        <Link to="/admin" className="back-link">
          ← Back to quizzes
        </Link>

        <div className="dash-header">
          <div>
            <p className="eyebrow">Results</p>
            <h1>{quiz?.title || "Quiz"}</h1>
          </div>
          {average !== null && (
            <div className="avg-badge">
              <span className="avg-number">{average.toFixed(0)}%</span>
              <span className="avg-label">class average</span>
            </div>
          )}
        </div>

        {loading && <p className="ink-soft">Loading…</p>}
        {grading && <p className="ink-soft">Grading new submissions…</p>}

        {!loading && results.length === 0 && (
          <div className="empty-state card">
            <p>No submissions yet.</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="card results-table">
            <div className="results-row results-head">
              <span>Student</span>
              <span>Score</span>
              <span>Submitted</span>
            </div>
            {results.map((r) => (
              <div className="results-row" key={r.id}>
                <span>{r.studentName || r.studentEmail}</span>
                <span className="results-score">
                  {r.score === null ? "Grading…" : `${r.score}/${r.total}`}
                </span>
                <span className="ink-soft">
                  {r.submittedAt?.toDate ? r.submittedAt.toDate().toLocaleString() : "—"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
