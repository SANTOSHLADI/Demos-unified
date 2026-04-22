/**
 * src/views/ForgotPassword.jsx
 * CHANGED: Removed aws-amplify. Password reset is now handled by Keycloak.
 */
import { login as kcLogin } from "../config/keycloak.js";

const ForgotPassword = ({ setShowForgotPassword }) => {
  return (
    <div className="text-center py-6">
      <p className="text-slate-500 mb-4 text-sm">
        Password reset is managed through the CloudThat identity portal (Keycloak).
        Click below to go to the login page where you can reset your password.
      </p>
      <button
        className="btn btn-primary py-2 px-6 mb-3"
        onClick={() => kcLogin(window.location.origin + "/")}
      >
        Go to Login / Reset Password
      </button>
      {setShowForgotPassword && (
        <div>
          <button
            className="text-sm text-slate-400 hover:text-slate-600 underline mt-2"
            onClick={() => setShowForgotPassword(false)}
          >
            Back to Login
          </button>
        </div>
      )}
    </div>
  );
};

export default ForgotPassword;
