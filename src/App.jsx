import { Navigate, Route, BrowserRouter as Router, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import RoleRedirect from "./pages/RoleRedirect";

import AdminDashboard from "./pages/admin/AdminDashboard";
import CreateQuiz from "./pages/admin/CreateQuiz";
import QuizResults from "./pages/admin/QuizResults";

import StudentDashboard from "./pages/student/StudentDashboard";
import TakeQuiz from "./pages/student/TakeQuiz";
import MyResults from "./pages/student/MyResults";

function HomeRedirect() {
  const { currentUser } = useAuth();
  return <Navigate to={currentUser ? "/redirect" : "/login"} replace />;
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/redirect" element={<RoleRedirect />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/create"
            element={
              <ProtectedRoute role="admin">
                <CreateQuiz />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/results/:quizId"
            element={
              <ProtectedRoute role="admin">
                <QuizResults />
              </ProtectedRoute>
            }
          />

          <Route
            path="/student"
            element={
              <ProtectedRoute role="student">
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/quiz/:quizId"
            element={
              <ProtectedRoute role="student">
                <TakeQuiz />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/results"
            element={
              <ProtectedRoute role="student">
                <MyResults />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}
