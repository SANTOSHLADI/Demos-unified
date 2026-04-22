/**
 * src/views/login/Main.jsx
 * CHANGED: Removed all aws-amplify / Auth.* calls.
 *          "Login with CloudThat" now redirects to Keycloak login page.
 *          The old email/password form is kept as a fallback for users
 *          who prefer direct Keycloak username/password login, but since
 *          Keycloak handles the form on its own hosted page, this component
 *          simply redirects — no credentials ever pass through this app.
 *
 * KEYCLOAK LOGIN FLOW:
 *   1. User clicks "Login with CloudThat"
 *   2. keycloak.login() redirects browser to Keycloak login page
 *   3. User authenticates on Keycloak
 *   4. Keycloak redirects back to app with auth code
 *   5. keycloak-js exchanges code for tokens (PKCE)
 *   6. App.jsx calls getUserDetails() and sets userDetails in context
 */
import dom from "@left4code/tw-starter/dist/js/dom";
import logoUrl from "@/assets/images/CT_logo.png";
import illustrationUrl from "@/assets/images/illustration.svg";
import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import UserContext from "../../Context/UserContext";
import { login as kcLogin, isAuthenticated } from "../../config/keycloak.js";

function Main() {
  const navigate   = useNavigate();
  const { userDetails } = useContext(UserContext);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    dom("body").removeClass("main").removeClass("error-page").addClass("login");
  }, []);

  // If already logged in, redirect away
  useEffect(() => {
    if (isAuthenticated() && userDetails) {
      const saved = window.localStorage.getItem("currentPage") || "/";
      navigate(saved === "/login" ? "/" : saved, { replace: true });
    }
  }, [userDetails, navigate]);

  /**
   * Redirect to Keycloak login page.
   * After login, Keycloak redirects back here; App.jsx handles the token.
   */
  const loginWithCloudThat = () => {
    // Store intended destination so App.jsx can redirect after login
    const currentPath = window.location.pathname;
    if (currentPath !== "/login") {
      window.sessionStorage.setItem("postLoginRedirect", currentPath);
    }
    kcLogin(window.location.origin + "/");
  };

  return (
    <div>
      <div className="container sm:px-10">
        <div className="block xl:grid grid-cols-2 gap-4">
          {/* BEGIN: Login Info */}
          <div className="hidden xl:flex flex-col min-h-screen">
            <a href="/" className="-intro-x flex items-center pt-5">
              <img alt="CloudThat Logo" className="w-auto h-6" src={logoUrl} />
            </a>
            <div className="my-auto">
              <img
                alt="Illustration"
                className="-intro-x w-1/2 -mt-16"
                src={illustrationUrl}
              />
              <div className="-intro-x text-white font-medium text-4xl leading-tight mt-10">
                Demos | cloudthat.com
              </div>
            </div>
          </div>
          {/* END: Login Info */}

          {/* BEGIN: Login Form */}
          <div className="h-screen xl:h-auto flex py-5 xl:py-0 my-10 xl:my-0">
            <div className="my-auto mx-auto xl:ml-20 bg-white dark:bg-darkmode-600 xl:bg-transparent px-5 sm:px-8 py-8 xl:p-0 rounded-md shadow-md xl:shadow-none w-full sm:w-3/4 lg:w-2/4 xl:w-auto">
              <h2 className="intro-x font-bold text-2xl xl:text-3xl text-center xl:text-left">
                Sign In
              </h2>
              <div className="intro-x mt-2 text-slate-400 xl:text-left text-center">
                Sign in to access the CloudThat Demos Portal
              </div>

              {errorMessage && (
                <div className="text-red-600 dark:text-red-400 text-sm mt-4 text-center">
                  {errorMessage}
                </div>
              )}

              <div className="intro-x mt-8">
                {/* Primary login — Keycloak */}
                <button
                  className="btn btn-primary py-3 px-4 w-full xl:mr-3 align-top mb-3"
                  onClick={loginWithCloudThat}
                >
                  Login with CloudThat
                </button>
              </div>

              <div className="intro-x mt-6 text-slate-400 text-xs text-center">
                You will be redirected to the CloudThat identity portal.
                <br />
                Only CloudThat employees can access this system.
              </div>
            </div>
          </div>
          {/* END: Login Form */}
        </div>
      </div>
    </div>
  );
}

export default Main;
