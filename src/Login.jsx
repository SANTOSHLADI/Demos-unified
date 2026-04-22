/**
 * src/Login.jsx
 * CHANGED: Removed all aws-amplify calls.
 *          Replaced with single Keycloak login redirect.
 */
import { useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import logoUrl from "/genai/assets/Logo.png";
import illustrationUrl from "/genai/assets/illustration.svg";
import UserContext from "./Context/UserContext";
import { login as kcLogin, isAuthenticated } from "./config/keycloak.js";

function Main() {
  const navigate = useNavigate();
  const { userDetails } = useContext(UserContext);

  useEffect(() => {
    if (isAuthenticated() && userDetails) {
      navigate("/", { replace: true });
    }
  }, [userDetails, navigate]);

  const loginWithCloudThat = () => {
    sessionStorage.setItem("postLoginRedirect", window.location.pathname);
    kcLogin(window.location.origin + "/");
  };

  return (
    <div className="container sm:px-10">
      <div className="block xl:grid grid-cols-2 gap-4">
        <div className="hidden xl:flex flex-col min-h-screen">
          <a href="/" className="-intro-x flex items-center pt-5">
            <img alt="Logo" className="w-auto h-6" src={logoUrl} />
          </a>
          <div className="my-auto">
            <img alt="Illustration" className="-intro-x w-1/2 -mt-16" src={illustrationUrl} />
            <div className="-intro-x text-white font-medium text-4xl leading-tight mt-10">
              Demos | cloudthat.com
            </div>
          </div>
        </div>
        <div className="h-screen xl:h-auto flex py-5 xl:py-0 my-10 xl:my-0">
          <div className="my-auto mx-auto xl:ml-20 bg-white dark:bg-darkmode-600 xl:bg-transparent px-5 sm:px-8 py-8 xl:p-0 rounded-md shadow-md xl:shadow-none w-full sm:w-3/4 lg:w-2/4 xl:w-auto">
            <h2 className="intro-x font-bold text-2xl xl:text-3xl text-center xl:text-left">
              Sign In
            </h2>
            <div className="intro-x mt-2 text-slate-400 text-center xl:text-left">
              Sign in to access CloudThat Demos Portal
            </div>
            <div className="intro-x mt-8">
              <button
                className="btn btn-primary py-3 px-4 w-full"
                onClick={loginWithCloudThat}
              >
                Login with CloudThat
              </button>
            </div>
            <div className="intro-x mt-4 text-xs text-slate-400 text-center">
              You will be redirected to the CloudThat identity portal.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Main;
