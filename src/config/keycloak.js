/**
 * src/config/keycloak.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Keycloak OIDC integration — replaces aws-amplify entirely.
 *
 * HOW IT WORKS
 * ─────────────
 * Keycloak uses the Authorization Code Flow with PKCE (browser-safe).
 * This module wraps the `keycloak-js` adapter, which Keycloak ships.
 *
 * SETUP (one-time, Keycloak admin console)
 * ─────────────────────────────────────────
 * 1. Create realm:  demos
 * 2. Create client: demos-frontend
 *    - Client authentication: OFF  (public client)
 *    - Standard flow:         ON
 *    - Valid redirect URIs:   https://your-swa.azurestaticapps.net/*
 *                             http://localhost:5173/*
 *    - Web origins:           https://your-swa.azurestaticapps.net
 *                             http://localhost:5173
 * 3. Create users (or connect to LDAP/AD federation)
 * 4. For admin access: create realm role "admin", assign to admin users
 * 5. Add santosh.l@cloudthat.com as a user → assign role "admin"
 *
 * ENV (.env)
 * ──────────
 * VITE_KEYCLOAK_URL=https://your-keycloak.example.com
 * VITE_KEYCLOAK_REALM=demos
 * VITE_KEYCLOAK_CLIENT_ID=demos-frontend
 */

import Keycloak from "keycloak-js";

// ── Dev mock: used when VITE_KEYCLOAK_URL is not configured ──────────────────
const DEV_MODE = !import.meta.env.VITE_KEYCLOAK_URL;

const _mock = {
  authenticated: true,
  token: "dev-mock-token",
  tokenParsed: {
    sub: "dev-user",
    preferred_username: "dev-user",
    email: "dev@localhost.com",
    name: "Dev User",
    realm_access: { roles: ["admin"] },
  },
  hasRealmRole: (role) => role === "admin",
  login:  () => {},
  logout: () => { window.location.href = "/"; },
  updateToken: () => Promise.resolve(true),
  onTokenExpired: null,
};

const _kc = DEV_MODE ? _mock : new Keycloak({
  url:      import.meta.env.VITE_KEYCLOAK_URL,
  realm:    import.meta.env.VITE_KEYCLOAK_REALM    || "demos",
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || "demos-frontend",
});

let _initialized = false;

/**
 * Initialize Keycloak. Call once at app startup.
 * Returns true if user is already authenticated (existing session).
 */
export async function initKeycloak() {
  if (DEV_MODE) {
    console.warn("[DEV] Keycloak not configured — using mock auth. Set VITE_KEYCLOAK_URL in .env to use real Keycloak.");
    _initialized = true;
    return true;
  }
  if (_initialized) return _kc.authenticated;
  try {
    const authenticated = await _kc.init({
      onLoad:          "check-sso",
      silentCheckSsoRedirectUri:
        window.location.origin + "/silent-check-sso.html",
      pkceMethod:      "S256",
      checkLoginIframe: false,
    });
    _initialized = true;

    _kc.onTokenExpired = () => {
      _kc.updateToken(60).catch(() => {
        console.warn("Keycloak: token refresh failed — logging out");
        _kc.logout();
      });
    };

    return authenticated;
  } catch (err) {
    console.error("Keycloak init error:", err);
    return false;
  }
}

/** Redirect to Keycloak login page. */
export function login(redirectUri = window.location.href) {
  _kc.login({ redirectUri });
}

/** Redirect to Keycloak logout page, then return to app root. */
export function logout() {
  _kc.logout({ redirectUri: window.location.origin });
}

/** Return current access token (string) or null. */
export function getToken() {
  return _kc.token || null;
}

/**
 * Return the parsed token payload, e.g.:
 *   { sub, email, name, preferred_username, realm_access: { roles: [...] } }
 */
export function getTokenParsed() {
  return _kc.tokenParsed || null;
}

/** True if user is currently authenticated. */
export function isAuthenticated() {
  return !!_kc.authenticated;
}

/**
 * Check if the current user has a given realm-level role.
 * Admin role in Keycloak is "admin".
 */
export function hasRole(role) {
  return _kc.hasRealmRole(role);
}

/**
 * Is the current user an admin?
 * Checks BOTH realm role "admin" AND the ADMIN_EMAILS whitelist
 * (env var VITE_ADMIN_EMAILS, comma-separated).
 */
export function isAdmin() {
  if (!isAuthenticated()) return false;
  if (_kc.hasRealmRole("admin")) return true;

  // Fallback: email whitelist (matches original adminAuth.js logic)
  const adminEmails = (import.meta.env.VITE_ADMIN_EMAILS || "santosh.l@cloudthat.com")
    .split(",")
    .map((e) => e.trim().toLowerCase());
  const email = getTokenParsed()?.email?.toLowerCase() || "";
  return adminEmails.includes(email);
}

/**
 * Returns a headers object with Authorization Bearer token.
 * Use this when calling protected API endpoints.
 */
export function authHeaders() {
  const token = getToken();
  if (!token) return { "Content-Type": "application/json" };
  return {
    "Content-Type":  "application/json",
    "Authorization": `Bearer ${token}`,
  };
}

/**
 * Get user profile object matching the shape the app already uses
 * (userDetails?.attributes?.email, userDetails?.attributes?.name).
 * This keeps all existing UI code working without changes.
 */
export function getUserDetails() {
  const parsed = getTokenParsed();
  if (!parsed) return null;
  return {
    username:   parsed.preferred_username || parsed.sub,
    attributes: {
      email:  parsed.email || "",
      name:   parsed.name  || parsed.preferred_username || "",
      sub:    parsed.sub,
    },
  };
}

export default _kc;
