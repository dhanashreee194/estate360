import { createContext, useContext, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebaseConfig";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const login = async (email, password) => {
    console.log("Login attempt with:", email);
    try {
      // First, try to sign in with email and password
      console.log("Attempting to sign in with Firebase Auth...");
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      console.log(
        "Firebase Auth successful, user ID:",
        userCredential.user.uid
      );

      const userId = userCredential.user.uid;
      const userEmail = userCredential.user.email;

      // Then get the user document
      console.log("Fetching user document from Firestore...");
      const userDocRef = doc(db, "users", userId);
      const userDoc = await getDoc(userDocRef);
      console.log("User document exists:", userDoc.exists());

      let userData = { role: "user" };

      // If user document doesn't exist, create it
      if (!userDoc.exists()) {
        console.log("User document not found, creating one...");
        const newUserData = {
          email: userEmail,
          role: "user",
          companyId: null,
          status: "active",
          createdAt: new Date().toISOString(),
          lastLogin: new Date().toISOString(),
        };
        console.log("Creating user document with data:", newUserData);
        await setDoc(userDocRef, newUserData);
        userData = newUserData;
      } else {
        userData = userDoc.data();
        console.log("Found existing user data:", userData);
        // Update last login time
        await setDoc(
          userDocRef,
          { lastLogin: new Date().toISOString() },
          { merge: true }
        );
      }

      const user = {
        uid: userId,
        email: userEmail,
        role: userData.role || "user",
        companyId: userData.companyId ?? null,
        status: userData.status ?? "active",
        emailVerified: userCredential.user.emailVerified,
      };

      console.log("Setting current user:", user);
      setCurrentUser(user);

      // Verify the user is actually set
      console.log("Current user after set:", currentUser);

      return { success: true, user };
    } catch (error) {
      console.error("Login error details:", {
        code: error.code,
        message: error.message,
        stack: error.stack,
      });

      let errorMessage = "Failed to sign in. Please check your credentials.";

      // More specific error messages
      if (error.code === "auth/user-not-found") {
        errorMessage =
          "No account found with this email. Please sign up first.";
      } else if (error.code === "auth/wrong-password") {
        errorMessage = "Incorrect password. Please try again.";
      } else if (error.code === "auth/too-many-requests") {
        errorMessage =
          "Too many failed login attempts. Please try again later or reset your password.";
      } else if (error.code === "auth/user-disabled") {
        errorMessage =
          "This account has been disabled. Please contact support.";
      }

      return {
        success: false,
        error: errorMessage,
        code: error.code,
      };
    }
  };

  const logout = async () => {
    try {
      await firebaseSignOut(auth);
      setCurrentUser(null);
      return { success: true };
    } catch (error) {
      console.error("Logout error:", error);
      return { success: false, error: error.message };
    }
  };

  const resetPassword = async (email) => {
    try {
      await sendPasswordResetEmail(auth, email);
      return { success: true };
    } catch (error) {
      let message = "Failed to send reset email.";
      if (error.code === "auth/user-not-found") {
        message = "No account found with this email.";
      } else if (error.code === "auth/invalid-email") {
        message = "Invalid email address.";
      }
      return { success: false, error: message, code: error.code };
    }
  };

  const signup = async (email, password) => {
    try {
      // Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      // Create user document in Firestore
      await setDoc(doc(db, "users", userCredential.user.uid), {
        email: email,
        role: "user",
        companyId: null,
        status: "active",
        createdAt: new Date().toISOString(),
      });

      // Update current user state
      const user = {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        role: "user",
        companyId: null,
        status: "active",
      };
      setCurrentUser(user);

      return { success: true, user };
    } catch (error) {
      console.error("Signup error:", error);
      return { success: false, error: error.message };
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (user) {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setCurrentUser({
              uid: user.uid,
              email: user.email,
              role: userData.role || "user",
              companyId: userData.companyId ?? null,
              status: userData.status ?? "active",
            });
          } else {
            // Fallback if user doc missing
            setCurrentUser({ uid: user.uid, email: user.email, role: "user" });
          }
        } else {
          setCurrentUser(null);
        }
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    loading,
    login,
    logout,
    signup,
    resetPassword,
    isAuthenticated: !!currentUser,
    isAdmin: currentUser?.role === "admin",
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
