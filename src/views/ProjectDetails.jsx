/**
 * src/views/ProjectDetails.jsx
 *
 * CHANGES:
 *  1. "Try it for Free" now requires Keycloak login
 *     - If not logged in → opens LoginModal first, then redirects after login
 *  2. Project data received from Dashboard via router state (location.state.projectDetail)
 *     OR fetched from Azure API if navigated directly by URL
 *  3. Works with both static PROJECTS array and API-loaded projects
 *  4. "Book a Demo" is always available (no login required)
 */

import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Lucide from "../base-components/lucide";
import BookDemoModal from "../components/BookDemoModal";
import LoginModal from "../components/LoginModal";
import { FIXED_INDUSTRIES, PROJECTS } from "./Dashboard";
import { isAuthenticated, login } from "../config/keycloak.js";

// ── helpers ───────────────────────────────────────────────────────────────────
const getYouTubeVideoId = (url = "") => {
  const regex =
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
};

const industryLabel = (industryId = "") => {
  const found = FIXED_INDUSTRIES.find((i) => i.id === industryId);
  if (found) return found.name;
  // try to make it readable from raw string
  return industryId.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
};

// ── component ─────────────────────────────────────────────────────────────────
export const ProjectDetails = () => {
  const { projectName }  = useParams();
  const location         = useLocation();
  const navigate         = useNavigate();

  const [project, setProject]           = useState(null);
  const [loading, setLoading]           = useState(true);
  const [showBookDemo, setShowBookDemo] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [selectedImage, setSelectedImage]   = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // ── resolve project ─────────────────────────────────────────────────────
  useEffect(() => {
    // Prefer data passed via navigation state (avoids extra API call)
    const passedData = location?.state?.projectDetail;

    if (passedData && typeof passedData === "object") {
      setProject(passedData);
      setLoading(false);
      return;
    }

    const searchTitle =
      (typeof passedData === "string" ? passedData : null) ||
      decodeURIComponent(projectName || "");

    // Try static array first
    const staticFound = PROJECTS.find(
      (p) =>
        p.title === searchTitle ||
        p.title.toLowerCase().replace(/\s+/g, "-") === searchTitle.toLowerCase()
    );

    if (staticFound) {
      setProject(staticFound);
      setLoading(false);
      return;
    }

    // Try Azure API
    const apiUrl = import.meta.env.VITE_AZURE_API_URL;
    if (apiUrl) {
      fetch(`${apiUrl}/user/projects/${encodeURIComponent(searchTitle)}`, {
        headers: { "Content-Type": "application/json" },
      })
        .then((r) => r.json())
        .then((data) => {
          const item = data?.project || data;
          if (item?.title) {
            // normalise to the same shape
            setProject(item);
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }

    window.localStorage.setItem("currentPage", window.location.pathname);
  }, [projectName, location]);

  // ── "Try it for Free" click ──────────────────────────────────────────────
  const handleTryItFree = () => {
    if (!isAuthenticated()) {
      // Store destination so login can redirect back
      sessionStorage.setItem("postLoginRedirect", window.location.pathname);
      setShowLoginModal(true);
      return;
    }
    const dest = project?.path || project?.path;
    if (!dest) return;
    if (dest.startsWith("http")) {
      window.open(dest, "_blank", "noopener,noreferrer");
    } else {
      navigate(dest);
    }
  };

  // ── loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600">Loading project details...</p>
        </div>
      </div>
    );
  }

  // ── not found ─────────────────────────────────────────────────────────────
  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Project Not Found</h1>
          <button
            onClick={() => navigate("/")}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // ── derive display fields from either shape ──────────────────────────────
  // API raw shape uses industry[] array; static shape uses flat fields
  const firstInd      = Array.isArray(project.industry) ? (project.industry[0] || {}) : {};
  const videoId       = getYouTubeVideoId(project.youtubeUrl || project.youtube_link || "");
  const techStack     = project.techStack || (Array.isArray(project.category) ? project.category : []);
  const images        = project.images || [];
  const headline      = project.marketingHeadline || firstInd.marketing_headline || "";
  const overview      = project.demoOverview      || firstInd.industry_description || firstInd.description || project.description || "";
  const problem       = project.problemStatement  || firstInd.problem_statement || "";
  const solution      = project.solution          || firstInd.solution || "";
  const industryId    = project.industryId        || "";
  const industryName  = industryLabel(industryId) || (project.Primary_industry || "");

  return (
    <>
      <div className="min-h-screen bg-gray-50 py-4">
        <div className="max-w-6xl mx-auto px-4">
          {/* Back */}
          <Lucide
            icon="ArrowLeftCircle"
            className="w-10 h-10 cursor-pointer my-5 text-gray-600 hover:text-primary transition-colors"
            onClick={() => navigate("/")}
          />

          <div className="bg-white rounded-lg shadow-lg pt-2 px-8 pb-8">
            {/* Header */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-1">{project.title}</h1>
              <p className="font-semibold text-gray-400 text-sm mb-3">{industryName}</p>
              {techStack.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {techStack.map((tag, i) => (
                    <span
                      key={i}
                      className="inline-block bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Two-column layout */}
            <div className="flex flex-col lg:flex-row gap-8 mb-8">
              {/* LEFT — video + screenshots */}
              <div className="lg:w-1/2">
                <div
                  className="relative w-full rounded-xl overflow-hidden shadow-2xl"
                  style={{ paddingBottom: "56.25%" }}
                >
                  {selectedImage ? (
                    <>
                      <img
                        src={selectedImage}
                        alt="Enlarged screenshot"
                        className="absolute inset-0 w-full h-full object-cover rounded-xl"
                        onClick={() => setSelectedImage(null)}
                      />
                      <button
                        onClick={() => setSelectedImage(null)}
                        className="absolute top-2 right-2 text-white bg-black bg-opacity-50 rounded-full p-1.5 hover:bg-opacity-75 z-10"
                      >
                        <Lucide icon="X" className="w-5 h-5" />
                      </button>
                    </>
                  ) : videoId ? (
                    <iframe
                      className="absolute inset-0 w-full h-full rounded-xl"
                      src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&autoplay=0&controls=1&showinfo=0`}
                      title={`${project.title} Demo Video`}
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gray-100 flex flex-col items-center justify-center rounded-xl">
                      <Lucide icon="Video" className="w-12 h-12 text-gray-300 mb-2" />
                      <p className="text-sm text-gray-400">No video available</p>
                    </div>
                  )}
                </div>

                {/* Screenshot carousel */}
                {images.length > 0 && (
                  <div className="mt-4 relative">
                    <div className="overflow-hidden rounded-lg">
                      <div
                        className="flex transition-transform duration-300 ease-in-out"
                        style={{ transform: `translateX(-${currentImageIndex * 25}%)` }}
                      >
                        {images.map((img, idx) => (
                          <div key={idx} className="flex-shrink-0 w-1/4 px-1">
                            <img
                              src={img}
                              alt={`Screenshot ${idx + 1}`}
                              className="w-full h-28 object-cover rounded-lg cursor-pointer hover:scale-105 hover:shadow-xl transition-all duration-300"
                              onClick={() => {
                                setSelectedImage(img);
                                setCurrentImageIndex(Math.max(0, Math.min(images.length - 4, idx - 1)));
                              }}
                              onError={(e) => { e.currentTarget.src = "/dashboard/images/GenAIDashboard.png"; }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                    {currentImageIndex > 0 && (
                      <button
                        onClick={() => setCurrentImageIndex((p) => Math.max(0, p - 1))}
                        className="absolute -left-4 top-1/2 -translate-y-1/2 bg-white shadow-lg border border-gray-200 text-gray-700 w-10 h-10 rounded-full hover:bg-gray-50 z-20 flex items-center justify-center"
                      >
                        <Lucide icon="ChevronLeft" className="w-5 h-5" />
                      </button>
                    )}
                    {currentImageIndex < images.length - 4 && (
                      <button
                        onClick={() => setCurrentImageIndex((p) => Math.min(images.length - 4, p + 1))}
                        className="absolute -right-4 top-1/2 -translate-y-1/2 bg-white shadow-lg border border-gray-200 text-gray-700 w-10 h-10 rounded-full hover:bg-gray-50 z-20 flex items-center justify-center"
                      >
                        <Lucide icon="ChevronRight" className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* RIGHT — text + buttons */}
              <div className="lg:w-1/2">
                {(overview) && (
                  <div className="mb-5">
                    <h2 className="text-xl font-semibold text-gray-800 mb-3">Demo Overview</h2>
                    <p className="text-gray-700 leading-relaxed text-justify">{overview}</p>
                  </div>
                )}
                {problem && (
                  <div className="mb-5">
                    <h3 className="text-xl font-semibold text-gray-800 mb-3">Problem Statement</h3>
                    <p className="text-gray-700 leading-relaxed text-justify text-sm">{problem}</p>
                  </div>
                )}
                {solution && (
                  <div className="mb-6">
                    <h3 className="text-xl font-semibold text-gray-800 mb-3">Solution</h3>
                    <p className="text-gray-700 leading-relaxed text-justify text-sm">{solution}</p>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex flex-col lg:flex-row gap-4">
                  {/* Book a Demo — no login required */}
                  <button
                    onClick={() => setShowBookDemo(true)}
                    className="w-full lg:flex-1 bg-[#1e3a8a] text-white px-3 py-2 rounded-lg hover:bg-blue-900 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 shadow-md transition-all duration-300 font-semibold text-sm whitespace-nowrap"
                  >
                    Book a Demo
                  </button>

                  {/* Try it for Free — requires Keycloak login */}
                  <button
                    onClick={handleTryItFree}
                    className="w-full lg:flex-1 bg-[#1e3a8a] text-white px-3 py-2 rounded-lg hover:bg-blue-900 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 shadow-md transition-all duration-300 font-semibold text-sm whitespace-nowrap"
                  >
                    Try it for Free
                  </button>

                  <button
                    onClick={() => navigate("/")}
                    className="w-full lg:flex-1 bg-[#1e3a8a] text-white px-3 py-2 rounded-lg hover:bg-blue-900 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 shadow-md transition-all duration-300 font-semibold text-sm whitespace-nowrap"
                  >
                    Explore More Projects
                  </button>
                </div>

                {/* Login hint when not logged in */}
                {!isAuthenticated() && (
                  <p className="text-xs text-gray-400 mt-3 text-center">
                    * "Try it for Free" requires a CloudThat account.{" "}
                    <button
                      className="text-blue-500 underline"
                      onClick={() => setShowLoginModal(true)}
                    >
                      Sign in
                    </button>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Book Demo Modal */}
      <BookDemoModal
        isOpen={showBookDemo}
        onClose={() => setShowBookDemo(false)}
        project={project}
      />

      {/* Login Modal — shown when Try it for Free clicked without auth */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        projectName={project?.title}
        onBookDemo={() => {
          setShowLoginModal(false);
          setShowBookDemo(true);
        }}
      />
    </>
  );
};
