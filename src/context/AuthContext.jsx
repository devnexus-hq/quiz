import { createContext, useContext, useEffect, useState } from "react";
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext(null);

const SCHOOL_DOMAIN = (import.meta.env.VITE_SCHOOL_EMAIL_DOMAIN || "").toLowerCase();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCurrentUser(null);
        setRole(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db, "users", user.uid);
      const snap = await getDoc(userRef);

      if (snap.exists()) {
        setRole(snap.data().role);
      } else {
        // First time this account has signed in — seed its profile.
        // Every self-created profile is a "student"; Firestore rules enforce
        // this too. Admin is never assigned by client code — see README for
        // how to grant it manually in the Firebase console.
        await setDoc(userRef, {
          email: user.email,
          name: user.displayName || "",
          role: "student",
          createdAt: serverTimestamp(),
        });
        setRole("student");
      }

      setCurrentUser(user);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function signupStudent(email, password) {
    const normalizedEmail = email.trim().toLowerCase();

    if (SCHOOL_DOMAIN && !normalizedEmail.endsWith("@" + SCHOOL_DOMAIN)) {
      throw new Error(`Please use your school email ending in @${SCHOOL_DOMAIN}`);
    }

    const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
    await setDoc(doc(db, "users", credential.user.uid), {
      email: normalizedEmail,
      role: "student",
      createdAt: serverTimestamp(),
    });
    return credential;
  }

  function logout() {
    return signOut(auth);
  }

  const value = { currentUser, role, loading, login, signupStudent, logout };

  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
