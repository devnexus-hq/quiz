import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/navbar.css";

export default function Navbar() {
  const { currentUser, role, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={role === "admin" ? "/admin" : "/student"} className="navbar-brand">
          <span className="navbar-mark">Q</span>
          <span>Quizmaster</span>
        </Link>

        {currentUser && (
          <div className="navbar-right">
            <span className="navbar-user">
              {currentUser.displayName || currentUser.email}
              <span className="navbar-role">{role}</span>
            </span>
            <button className="btn btn-ghost" onClick={handleLogout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
