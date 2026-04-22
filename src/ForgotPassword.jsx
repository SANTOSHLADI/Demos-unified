/**
 * src/ForgotPassword.jsx  (also used as src/views/ForgotPassword.jsx)
 * CHANGED: Removed all aws-amplify / Auth.forgotPassword calls.
 *
 * With Keycloak, password reset is handled entirely by Keycloak's
 * built-in "Forgot Password" flow on the Keycloak login page.
 * This component now simply redirects to the Keycloak account page
 * where the user can reset their password.
 *
 * To enable the forgot-password flow in Keycloak:
 *   Realm settings → Login → "Forgot password" → ON
 */
import { useNavigate } from "react-router-dom";
import { login as kcLogin } from "./config/keycloak.js";

export const ForgotPassword = ({ setShowForgotPassword }) => {
  const navigate = useNavigate();

  const handleResetRedirect = () => {
    // Redirect to Keycloak login; user can click "Forgot Password" there
    kcLogin(window.location.origin + "/");
  };

  return (
    <div className="text-center py-6">
      <p className="text-slate-500 mb-4">
        Password reset is managed through the CloudThat identity portal.
      </p>
      <button
        className="btn btn-primary py-2 px-6 mb-3"
        onClick={handleResetRedirect}
      >
        Go to Login / Reset Password
      </button>
      <br />
      {setShowForgotPassword && (
        <button
          className="text-sm text-slate-400 hover:text-slate-600 underline"
          onClick={() => setShowForgotPassword(false)}
        >
          Back to Login
        </button>
      )}
    </div>
  );
};

export default ForgotPassword;
