import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/Navbar";
import "../../styles/dashboard.css";
import "../../styles/results.css";

export default function MyResults() {
  const { currentUser } = useAuth();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, "results"),
      where("studentId", "==", currentUser.uid),
      orderBy("submittedAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setResults(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, [currentUser]);

  return (
    <div className="page">
      <Navbar />
      <div className="container dash">
        <div className="dash-header">
          <div>
            <p className="eyebrow">Student</p>
            <h1>My results</h1>
          </div>
        </div>

        {loading && <p className="ink-soft">Loading…</p>}

        {!loading && results.length === 0 && (
          <div className="empty-state card">
            <p>You haven't taken any quizzes yet.</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="card results-table">
            <div className="results-row results-head">
              <span>Quiz</span>
              <span>Score</span>
              <span>Submitted</span>
            </div>
            {results.map((r) => (
              <div className="results-row" key={r.id}>
                <span>{r.quizTitle}</span>
                <span className="results-score">
                  {r.score === null
                    ? "Awaiting grade"
                    : `${r.score}/${r.total} (${Math.round((r.score / r.total) * 100)}%)`}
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
