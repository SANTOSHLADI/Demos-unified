/**
 * src/App.jsx
 * CHANGED: Removed aws-amplify / Amplify.configure / Auth.currentAuthenticatedUser
 *          Replaced with keycloak-js init + getUserDetails()
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RecoilRoot } from "recoil";
import { fetchData } from "./AdminPanel/Api.jsx";
import { SearchProvider } from "./Context/SearchContext.jsx";
import UserContext from "./Context/UserContext";
import Router from "./router";

// ── Keycloak (replaces aws-amplify) ──────────────────────────────────────────
import { initKeycloak, getUserDetails, isAdmin } from "./config/keycloak.js";

function App() {
  const navigate = useNavigate();
  const [userState, setUserState] = useState({
    fetchNewData:               false,
    successfullyFetchedDetails: false,
    currentPage:                window.localStorage.getItem("currentPage") || "/",
    userDetails:                null,
  });
  const [metadata, setMetadata] = useState([]);

  // ── Initialize Keycloak on mount ────────────────────────────────────────────
  useEffect(() => {
    window.localStorage.setItem("currentPage", window.location.pathname);

    initKeycloak().then((authenticated) => {
      if (authenticated) {
        const details = getUserDetails();
        setUserState((prev) => ({ ...prev, userDetails: details }));

        // Handle post-login redirect stored before Keycloak redirected away
        const redirect = window.sessionStorage.getItem("postLoginRedirect");
        if (redirect) {
          window.sessionStorage.removeItem("postLoginRedirect");
          navigate(redirect);
        } else {
          const saved = window.localStorage.getItem("currentPage");
          if (saved && saved !== window.location.pathname) {
            navigate(saved);
          }
        }
      }
    });

    loadMetadata();
  }, []);

  // ── Refresh metadata when admin panel is focused (if stale) ────────────────
  useEffect(() => {
    let lastFetch = Date.now();
    const handleFocus = () => {
      if (!window.location.pathname.includes("admin")) return;
      if (Date.now() - lastFetch > 10 * 60 * 1000) {
        loadMetadata();
        lastFetch = Date.now();
      }
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, []);

  const loadMetadata = async () => {
    setMetadata([]);
    try {
      const data = await fetchData();
      setMetadata(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("App: error loading metadata:", err);
      setMetadata([]);
    }
  };

  /**
   * updateCurrentUser — called after Keycloak redirects back.
   * Reads the current token and updates React state.
   * Kept for backward compatibility with components that call it.
   */
  const updateCurrentUser = async () => {
    const details = getUserDetails();
    if (details) {
      setUserState((prev) => ({ ...prev, userDetails: details }));
    }
  };

  return (
    <UserContext.Provider
      value={{
        userDetails:     userState?.userDetails,
        userState,
        setUserState,
        updateCurrentUser,
        metadata,
        setMetadata,
        refreshMetadata: loadMetadata,
      }}
    >
      <SearchProvider>
        <RecoilRoot>
          <Router />
        </RecoilRoot>
      </SearchProvider>
    </UserContext.Provider>
  );
}

export default App;
