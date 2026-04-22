/**
 * src/utils/adminAuth.js
 * CHANGED: Removed AWS Cognito attribute checks.
 *          Now reads role + email from Keycloak token via keycloak.js.
 *
 * Admin access is granted when EITHER:
 *   (a) The Keycloak realm role "admin" is assigned to the user, OR
 *   (b) The user's email is in the VITE_ADMIN_EMAILS list
 *       (default: "santosh.l@cloudthat.com")
 *
 * The shape of userDetails passed around the app is:
 *   { attributes: { email, name, sub }, username }
 * This matches what getUserDetails() returns in keycloak.js.
 */

import { isAdmin as kcIsAdmin, isAuthenticated } from "../config/keycloak.js";

/**
 * Check if a userDetails object (from UserContext) belongs to an admin.
 * Used by AdminRoute and top-bar to show/hide admin UI.
 */
export const checkAdminAccess = (userDetails) => {
  if (!userDetails) return false;
  // Delegate to keycloak.js which checks realm role + email whitelist
  return kcIsAdmin();
};

/**
 * Legacy helper — kept for any component that imports isAdmin(email) directly.
 */
export const isAdmin = (email) => {
  if (!email) return false;
  const adminEmails = (
    import.meta.env.VITE_ADMIN_EMAILS || "santosh.l@cloudthat.com"
  )
    .split(",")
    .map((e) => e.trim().toLowerCase());
  return adminEmails.includes(email.toLowerCase());
};

/**
 * Async version used in some dashboard pages.
 * With Keycloak the token is local — no network call needed.
 */
export const isAdminAccess = async (email, setIsAdmin) => {
  setIsAdmin(isAdmin(email));
};
