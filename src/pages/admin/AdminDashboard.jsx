import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import Navbar from "../../components/Navbar";
import "../../styles/dashboard.css";

export default function AdminDashboard() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "quizzes"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setQuizzes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  async function togglePublish(quiz) {
    await updateDoc(doc(db, "quizzes", quiz.id), { isPublished: !quiz.isPublished });
  }

  async function handleDelete(quiz) {
    if (!confirm(`Delete "${quiz.title}"? This can't be undone.`)) return;
    await deleteDoc(doc(db, "quizzes", quiz.id));
    await deleteDoc(doc(db, "answerKeys", quiz.id)).catch(() => {});
  }

  return (
    <div className="page">
      <Navbar />
      <div className="container dash">
        <div className="dash-header">
          <div>
            <p className="eyebrow">Admin</p>
            <h1>Your quizzes</h1>
          </div>
          <Link to="/admin/create" className="btn btn-gold">
            + New quiz
          </Link>
        </div>

        {loading && <p className="ink-soft">Loading…</p>}

        {!loading && quizzes.length === 0 && (
          <div className="empty-state card">
            <p>No quizzes yet. Create your first one to get started.</p>
          </div>
        )}

        <div className="quiz-list">
          {quizzes.map((quiz) => (
            <div className="quiz-row card" key={quiz.id}>
              <div className="quiz-row-main">
                <h3>{quiz.title}</h3>
                <p className="quiz-row-meta">
                  {quiz.questions?.length || 0} items
                  <span className={`status-pill ${quiz.isPublished ? "status-live" : "status-draft"}`}>
                    {quiz.isPublished ? "Published" : "Draft"}
                  </span>
                </p>
              </div>
              <div className="quiz-row-actions">
                <Link className="btn btn-ghost" to={`/admin/results/${quiz.id}`}>
                  Results
                </Link>
                <button className="btn btn-ghost" onClick={() => togglePublish(quiz)}>
                  {quiz.isPublished ? "Unpublish" : "Publish"}
                </button>
                <button className="btn btn-danger" onClick={() => handleDelete(quiz)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
