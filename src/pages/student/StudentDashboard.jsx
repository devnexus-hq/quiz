import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/Navbar";
import "../../styles/dashboard.css";

export default function StudentDashboard() {
  const { currentUser } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [myResults, setMyResults] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, "quizzes"),
      where("isPublished", "==", true),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setQuizzes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, "results"), where("studentId", "==", currentUser.uid));
    const unsub = onSnapshot(q, (snap) => {
      const map = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        map[data.quizId] = data;
      });
      setMyResults(map);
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
            <h1>Available quizzes</h1>
          </div>
          <Link to="/student/results" className="btn btn-ghost">
            My results
          </Link>
        </div>

        {loading && <p className="ink-soft">Loading…</p>}

        {!loading && quizzes.length === 0 && (
          <div className="empty-state card">
            <p>No quizzes are available right now. Check back later.</p>
          </div>
        )}

        <div className="quiz-list">
          {quizzes.map((quiz) => {
            const done = myResults[quiz.id];
            return (
              <div className="quiz-row card" key={quiz.id}>
                <div className="quiz-row-main">
                  <h3>{quiz.title}</h3>
                  <p className="quiz-row-meta">
                    {quiz.questions?.length || 0} items
                    {done && done.score !== null && (
                      <span className="status-pill status-live">
                        Completed · {done.score}/{done.total}
                      </span>
                    )}
                    {done && done.score === null && (
                      <span className="status-pill status-draft">Submitted · Awaiting grade</span>
                    )}
                  </p>
                </div>
                <div className="quiz-row-actions">
                  {done ? (
                    <Link className="btn btn-ghost" to="/student/results">
                      View result
                    </Link>
                  ) : (
                    <Link className="btn btn-gold" to={`/student/quiz/${quiz.id}`}>
                      Take quiz
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
