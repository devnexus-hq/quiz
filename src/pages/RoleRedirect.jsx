import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RoleRedirect() {
  const { role } = useAuth();
  return <Navigate to={role === "admin" ? "/admin" : "/student"} replace />;
}
