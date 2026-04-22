/**
 * src/components/top-bar/Main.jsx
 * CHANGED: Removed `import { Auth } from "aws-amplify"`
 *          Replaced Auth.signOut() with keycloak logout()
 *          userDetails?.attributes?.name / email now come from Keycloak token
 *          (same shape — getUserDetails() in keycloak.js returns { attributes: { name, email } })
 *
 * ALL OTHER CODE IS UNCHANGED.
 */
import {
  Lucide,
} from "@/base-components";
import { useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { projects } from "../../assets/Examples.json";
import { admindata } from "../../assets/json/AdminPanel.json";
import { useSearch } from "../../Context/SearchContext.jsx";
import UserContext from "../../Context/UserContext";
import { checkAdminAccess } from "../../utils/adminAuth";
import { searchProjects } from "../../utils/searchUtils";

// ── Keycloak (replaces aws-amplify Auth) ─────────────────────────────────────
import { logout as kcLogout } from "../../config/keycloak.js";

function Main() {
  const { userDetails, setUserState, userState, metadata } = useContext(UserContext);
  const { searchTerm, setSearchTerm } = useSearch();
  const location  = useLocation();
  const navigate  = useNavigate();
  const isAdmin   = checkAdminAccess(userDetails);
  const [showDropdown, setShowDropdown]       = useState(false);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [expandedProject, setExpandedProject]   = useState(null);
  const [profileOpen, setProfileOpen]           = useState(false);
  const searchRef  = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchTerm && metadata && metadata.length > 0) {
      const filtered = searchProjects(metadata, searchTerm);
      setFilteredProjects(filtered);
      setShowDropdown(filtered.length > 0);
    } else {
      setFilteredProjects([]);
      setShowDropdown(false);
    }
    setExpandedProject(null);
  }, [searchTerm, metadata]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isProjectPage = () => {
    const p = location.pathname;
    return (
      p.includes("/project-details/") ||
      (p !== "/" && p !== "/dashboard" &&
       !p.includes("/adminpanel") && !p.includes("/debug"))
    );
  };

  const handleProjectSelect = (project, industryName = null) => {
    setSearchTerm("");
    setShowDropdown(false);
    const projectName  = project.title.replace(/\s+/g, "-");
    const industryParam = industryName ? `?industry=${encodeURIComponent(industryName)}` : "";
    navigate(`/project-details/${projectName}${industryParam}`);
  };

  // ── CHANGED: was Auth.signOut() — now Keycloak logout ────────────────────
  const handleLogout = () => {
    setUserState({ ...userState, userDetails: null });
    kcLogout(); // redirects to Keycloak, then back to app origin
  };

  const handleLoginRedirect = () => navigate("/login");

  const breadcrumbData = projects.find((item) => item.path === location.pathname);
  const adminData      = admindata.find((item)  => item.path === location.pathname);

  return (
    <>
      <div className="top-bar-boxed h-auto lg:h-[70px] z-[51] relative border-b border-white/[0.08] -mt-7 md:-mt-5 -mx-3 sm:-mx-8 px-3 sm:px-8 md:pt-0 mb-12">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between py-3 lg:py-0 lg:h-[70px]">
          <div className="flex items-center">
            <Link to="/" className="-intro-x hidden md:flex">
              <img
                alt="CloudThat Logo"
                className="w-auto h-6"
                src="/assets/images/CT_logo.png"
                onClick={() => navigate("/")}
              />
            </Link>

            <nav aria-label="breadcrumb" className="-intro-x h-full">
              <ol className="breadcrumb breadcrumb-light">
                <li className="breadcrumb-item">
                  <Link to="/">Application</Link>
                </li>
                {location.pathname === "/" ? (
                  <li className="breadcrumb-item active" aria-current="page">
                    Dashboard
                  </li>
                ) : breadcrumbData ? (
                  <li className="breadcrumb-item active" aria-current="page">
                    {breadcrumbData.title}
                  </li>
                ) : adminData ? (
                  <li className="breadcrumb-item active" aria-current="page">
                    {adminData.title}
                  </li>
                ) : null}
              </ol>
            </nav>
          </div>

          {/* Search Bar */}
          <div
            className="relative flex-1 flex justify-center lg:mx-8"
            ref={searchRef}
          >
            <div className="relative w-full max-w-2xl">
              <input
                type="text"
                className="form-control border-transparent bg-white/10 text-white placeholder-white/70 pr-10 w-full"
                placeholder="Search projects, industries, keywords…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() =>
                  filteredProjects.length > 0 && setShowDropdown(true)
                }
              />
              <Lucide
                icon="Search"
                className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 text-white/70 pointer-events-none"
              />
              {showDropdown && filteredProjects.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-darkmode-600 rounded-md shadow-xl z-50 max-h-96 overflow-y-auto">
                  {filteredProjects.map((project, idx) => (
                    <div
                      key={`${project.title}-${idx}`}
                      className="px-4 py-3 hover:bg-slate-100 dark:hover:bg-darkmode-400 cursor-pointer border-b last:border-0"
                      onClick={() => handleProjectSelect(project)}
                    >
                      <div className="font-medium text-slate-700 dark:text-slate-200">
                        {project.title}
                      </div>
                      {project.industries && project.industries.length > 0 && (
                        <div className="text-xs text-slate-400 mt-0.5">
                          {project.industries.join(", ")}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Profile — top right */}
          <div className="flex items-center relative" ref={profileRef}>
            {userDetails ? (
              <>
                <div
                  role="button"
                  className="w-8 h-8 rounded-full overflow-hidden shadow-lg cursor-pointer scale-110"
                  onClick={() => setProfileOpen((v) => !v)}
                >
                  <img alt="User" src="/assets/images/user.png" className="w-full h-full object-cover" />
                </div>
                {profileOpen && (
                  <div className="absolute right-0 top-10 w-56 rounded-md shadow-xl bg-primary z-[9999] text-white">
                    <div className="px-4 py-3 font-medium border-b border-white/10">
                      {userDetails?.attributes?.name}
                    </div>
                    <div className="px-4 py-2 text-sm flex items-center gap-2 border-b border-white/10">
                      <Lucide icon="Mail" className="w-4 h-4" />
                      {userDetails?.attributes?.email}
                    </div>
                    {isAdmin && (
                      <div
                        className="px-4 py-2 text-sm flex items-center gap-2 hover:bg-white/10 cursor-pointer border-b border-white/10"
                        onClick={() => { setProfileOpen(false); navigate("/adminpanel"); }}
                      >
                        <Lucide icon="User" className="w-4 h-4" />
                        Admin Panel
                      </div>
                    )}
                    <div
                      className="px-4 py-2 text-sm flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                      onClick={handleLogout}
                    >
                      <Lucide icon="LogOut" className="w-4 h-4" />
                      Logout
                    </div>
                  </div>
                )}
              </>
            ) : (
              <button
                className="btn btn-outline-secondary w-32 inline-block text-white relative z-50 cursor-pointer"
                onClick={handleLoginRedirect}
                style={{ pointerEvents: "auto" }}
              >
                Login
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default Main;
