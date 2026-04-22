/**
 * src/components/LoginModal.jsx
 * CHANGED: Removed `import { Auth } from "aws-amplify"`
 *          loginWithCloudThat() now calls keycloak.login()
 *          signIn() removed (Keycloak handles the form on its own page)
 *
 * ALL MODAL UI IS UNCHANGED.
 */
import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import UserContext from "../Context/UserContext";
import { getProjectPath } from "../utils/constants";

// ── Keycloak (replaces aws-amplify Auth) ─────────────────────────────────────
import { login as kcLogin } from "../config/keycloak.js";

const LoginModal = ({ isOpen, onClose, projectName, onBookDemo }) => {
  const navigate    = useNavigate();
  const { setUserState, userState } = useContext(UserContext);
  const [errorMessage, setErrorMessage] = useState("");

  if (!isOpen) return null;

  const loginWithCloudThat = () => {
    // Store current page so we can return after Keycloak redirects back
    sessionStorage.setItem("postLoginRedirect",
      window.location.pathname + window.location.search);
    if (projectName) {
      sessionStorage.setItem("autoLaunchProject", "true");
    }
    onClose();
    kcLogin(window.location.origin + window.location.pathname);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
      />

      {/* Modal card */}
      <div className="relative z-10 bg-white dark:bg-darkmode-600 rounded-xl shadow-2xl p-8 w-full max-w-md mx-4">
        {/* Close */}
        <button
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
          onClick={onClose}
        >
          ✕
        </button>

        <h2 className="text-2xl font-bold text-slate-700 dark:text-slate-200 mb-2">
          Sign In
        </h2>
        <p className="text-slate-500 text-sm mb-6">
          {projectName
            ? `Sign in to book a demo for "${projectName}"`
            : "Sign in to access CloudThat Demos"}
        </p>

        {errorMessage && (
          <div className="text-red-600 text-sm mb-4 text-center">
            {errorMessage}
          </div>
        )}

        <button
          className="btn btn-primary py-3 px-4 w-full"
          onClick={loginWithCloudThat}
        >
          Login with CloudThat
        </button>

        <p className="text-xs text-slate-400 mt-4 text-center">
          Only CloudThat employees can sign in.
          <br />
          External users please use the Book Demo button.
        </p>

        {onBookDemo && (
          <button
            className="btn btn-outline-secondary py-2 px-4 w-full mt-3 text-sm"
            onClick={() => { onClose(); onBookDemo(); }}
          >
            Book a Demo without signing in
          </button>
        )}
      </div>
    </div>
  );
};

export default LoginModal;
