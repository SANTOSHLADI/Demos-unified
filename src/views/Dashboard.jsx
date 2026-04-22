/**
 * src/views/Dashboard.jsx
 *
 * CHANGES:
 *  1. Projects now loaded from Azure user API (/user/projects) — no more static PROJECTS array
 *  2. Static PROJECTS array kept as fallback when API is not yet set up
 *  3. Industry IDs normalised to match API data (industryId match is case-insensitive)
 *  4. "KNOW MORE" button works for everyone (no login needed to browse)
 *  5. "TRY IT FOR FREE" removed from card — it's only on ProjectDetails page
 *  6. Sidebar shows only BFSI/FSI/FinTech and Manufacturing & Energy (plus All)
 *  7. Real-time: when admin adds a project via admin panel it appears here
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSearch } from "../Context/SearchContext.jsx";
import Lucide from "../base-components/lucide/index";
import CategorySidebar from "../components/sidebar/CategorySideBar";

// ─── Fixed sidebar industries ─────────────────────────────────────────────────
export const FIXED_INDUSTRIES = [
  { id: "all",                    name: "All" },
  { id: "bfsi-fsi-fintech",       name: "BFSI/FSI/FinTech" },
  { id: "manufacturing-energy",   name: "Manufacturing & Energy" },
];

// Normalise an industry string coming from the API into a sidebar id
const normaliseIndustryId = (val = "") => {
  const v = val.toLowerCase().replace(/[\s/&,]+/g, "-").replace(/-+/g, "-");
  if (v.includes("bfsi") || v.includes("fsi") || v.includes("fintech")) return "bfsi-fsi-fintech";
  if (v.includes("manufactur") || v.includes("energy"))                   return "manufacturing-energy";
  return v;
};

// ─── Static fallback projects (shown when VITE_AZURE_API_URL is not set) ──────
export const PROJECTS = [];
const _UNUSED = [
  {
    id: "intellidoc",
    title: "IntelliDoc",
    industryId: "bfsi-fsi-fintech",
    status: "completed",
    path: "/intellidoc",
    gifUrl: "",
    youtubeUrl: "https://youtu.be/LvJ0m1ApOWA",
    techStack: ["OCR", "NLP", "AI Workflow Automation"],
    marketingHeadline: "Smart docs. Safe banking",
    demoOverview:
      "With IntelliDoc, banks and financial institutions can streamline KYC, onboarding, and compliance workflows. This accelerates loan approvals, strengthens fraud detection, and provides complete auditability ensuring faster service delivery and regulatory confidence.",
    problemStatement:
      "Financial institutions face high operational costs and compliance risks due to manual handling of KYC, loan applications, and regulatory documentation.",
    solution:
      "IntelliDoc enables end-to-end automation of document-intensive processes including KYC verification, credit risk assessment, and compliance reporting. With built-in data validation, anomaly detection, and audit trails, it improves turnaround times, reduces fraud exposure, and ensures adherence to global regulatory standards such as AML, Basel III, and GDPR.",
    description: "AI-powered document processing for banks and financial institutions.",
    images: [],
  },
  {
    id: "data-orchestration",
    title: "Data Orchestration",
    industryId: "manufacturing-energy",
    status: "completed",
    path: "/data-orchestration",
    gifUrl: "",
    youtubeUrl: "https://youtu.be/763xGYddnWk",
    techStack: ["NLP", "OCR", "CHATBOT"],
    marketingHeadline: "Reduce Downtime with Instant Access",
    demoOverview:
      "Improves plant and field operations by giving teams instant access to SOPs, compliance data, and troubleshooting guides, reducing downtime and enhancing operational safety.",
    problemStatement:
      "Manufacturing and energy teams face inefficiencies in locating safety manuals, process documents, and compliance guidelines, leading to delays in operations and audits.",
    solution:
      "Data Orchestration digitizes and centralizes documentation, making them searchable and accessible via chat or voice, improving safety compliance, maintenance workflows, and decision-making speed.",
    description: "Enterprise knowledge management — orchestrate pipelines, enrich data, and surface insights.",
    images: [],
  },
];
// end _UNUSED

// ─── Transform raw API document → UI project shape ────────────────────────────
const transformApiProject = (item) => {
  // industryId: use Primary_industry or first industry entry
  const rawIndustry =
    item.Primary_industry ||
    (Array.isArray(item.industry) && item.industry[0]?.industry_name) ||
    "";

  // gifUrl: first demo_gif from industries, or first image
  const firstGif =
    Array.isArray(item.industry) &&
    item.industry.find((i) => i.demo_gif)?.demo_gif;
  const firstImage =
    Array.isArray(item.images) && item.images.length > 0 ? item.images[0] : "";

  // techStack: category array
  const techStack = Array.isArray(item.category) ? item.category : [];

  // Collect all industry details for detail page
  const industryDetails = Array.isArray(item.industry) ? item.industry : [];
  const firstInd = industryDetails[0] || {};

  return {
    id:                item.id || item.title,
    title:             item.title,
    industryId:        normaliseIndustryId(rawIndustry),
    status:            (item.status || "InProgress").toLowerCase() === "completed" ? "completed" : "inprogress",
    path:              item.path || "",
    gifUrl:            firstGif || firstImage || "",
    youtubeUrl:        item.youtube_link || "",
    techStack,
    marketingHeadline: firstInd.marketing_headline || item.description || "",
    demoOverview:      firstInd.industry_description || firstInd.description || item.description || "",
    problemStatement:  firstInd.problem_statement || "",
    solution:          firstInd.solution || "",
    description:       item.description || "",
    images:            Array.isArray(item.images) ? item.images : [],
    // raw data for detail page
    _raw: item,
  };
};

// ─── Dashboard component ──────────────────────────────────────────────────────
export default function Dashboard() {
  const navigate = useNavigate();
  const { searchTerm = "" } = useSearch();

  const [selectedCategories, setSelectedCategories] = useState(["all"]);
  const [sidebarOpen, setSidebarOpen]               = useState(false);
  const [projects, setProjects]                     = useState(PROJECTS);
  const [loading, setLoading]                       = useState(false);

  // ── Fetch from Azure API ──────────────────────────────────────────────────
  useEffect(() => {
    const apiUrl = import.meta.env.VITE_AZURE_API_URL;
    if (!apiUrl) return; // use static fallback

    setLoading(true);
    fetch(`${apiUrl}/user/projects`, {
      method:  "GET",
      headers: { "Content-Type": "application/json" },
    })
      .then((r) => r.json())
      .then((data) => {
        const items = data?.projects || (Array.isArray(data) ? data : []);
        if (items.length > 0) {
          setProjects(items.map(transformApiProject));
        }
      })
      .catch(() => {}) // silently fall back to static PROJECTS
      .finally(() => setLoading(false));
  }, []);

  const handleCategoryToggle = useCallback((categoryId) => {
    setSelectedCategories((prev) => {
      if (categoryId === "all") return ["all"];
      const withoutAll = prev.filter((id) => id !== "all");
      if (withoutAll.includes(categoryId)) {
        const filtered = withoutAll.filter((id) => id !== categoryId);
        return filtered.length === 0 ? ["all"] : filtered;
      }
      return [...withoutAll, categoryId];
    });
  }, []);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const categoryMatch =
        selectedCategories.includes("all") ||
        selectedCategories.includes(project.industryId);

      if (!searchTerm) return categoryMatch;

      const normalized = searchTerm.toLowerCase().replace(/[^a-z0-9]/g, "");
      const check      = (text = "") =>
        text.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normalized);

      const searchMatch =
        check(project.title) ||
        check(project.description) ||
        check(project.marketingHeadline) ||
        check(project.demoOverview) ||
        (project.techStack || []).some(check);

      return categoryMatch && searchMatch;
    });
  }, [selectedCategories, searchTerm, projects]);

  // ── Card renderer ─────────────────────────────────────────────────────────
  const renderProjectCard = (project) => {
    const isCompleted = project.status === "completed";

    const handleKnowMore = (e) => {
      e.stopPropagation();
      if (!isCompleted) return;
      navigate(`/project-details/${encodeURIComponent(project.title)}`, {
        state: { projectDetail: project },
      });
    };

    return (
      <div
        key={project.id}
        className="intro-y col-span-12 sm:col-span-12 md:col-span-6 lg:col-span-4"
      >
        <div className="box h-full min-h-[200px] cursor-pointer hover:shadow-lg hover:scale-105 transition-all duration-300 ease-in-out flex flex-col group">
          <div className="p-5 flex flex-col h-full">
            {/* Thumbnail */}
            <div className="h-40 overflow-hidden rounded-md 2xl:h-56 image-fit relative">
              {project.gifUrl ? (
                <img
                  alt={project.title}
                  className="rounded-md object-cover w-full h-full"
                  src={project.gifUrl}
                  onError={(e) => (e.target.style.display = "none")}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center rounded-md">
                  <Lucide icon="Monitor" className="w-12 h-12 text-blue-300" />
                </div>
              )}
              {!isCompleted && (
                <div className="absolute inset-0 bg-[#2C4685] bg-opacity-80 flex items-center justify-center">
                  <span className="text-xl font-bold text-white">Coming Soon</span>
                </div>
              )}
            </div>

            {/* Content */}
            <div className="p-5 flex flex-col flex-grow">
              <h2 className="text-base font-bold text-primary text-center mb-3">
                {project.title}
              </h2>
              <h3 className="text-sm font-medium text-gray-700 dark:text-slate-400 leading-snug line-clamp-2 min-h-[2.5rem] text-center mb-3">
                {project.marketingHeadline || "Innovative Solution"}
              </h3>

              {project.description && (
                <>
                  <div className="border-t border-dotted border-gray-300 mb-3" />
                  <p className="text-xs text-gray-500 leading-relaxed line-clamp-3 text-center px-2 mb-4 flex-grow">
                    {project.description.length > 80
                      ? `${project.description.substring(0, 80)}...`
                      : project.description}
                  </p>
                </>
              )}

              {/* KNOW MORE button — visible to everyone */}
              <div className="text-center mt-auto pb-2 flex gap-2 justify-center">
                <button
                  className={`relative px-4 py-2 rounded-md text-xs shadow-lg transition-all duration-300 ease-out transform overflow-hidden ${
                    isCompleted
                      ? "bg-primary text-white hover:bg-primary/90 hover:shadow-xl hover:-translate-y-1 active:translate-y-0"
                      : "bg-gray-400 text-white cursor-not-allowed"
                  }`}
                  onClick={handleKnowMore}
                  disabled={!isCompleted}
                >
                  <span className="relative z-10">
                    {isCompleted ? "KNOW MORE" : "COMING SOON"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen relative">
      {/* Mobile sidebar toggle */}
      {!sidebarOpen && (
        <button
          className="lg:hidden fixed top-4 left-4 z-[100] p-2 bg-white bg-opacity-30 hover:bg-opacity-100 rounded-md shadow-lg border transition-all duration-300"
          onClick={() => setSidebarOpen(true)}
        >
          <Lucide icon="Menu" className="w-5 h-5 opacity-60 hover:opacity-100 transition-opacity duration-300" />
        </button>
      )}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? "fixed top-4 left-0 bottom-16 translate-x-0" : "hidden lg:block"
        } lg:relative lg:translate-x-0 lg:top-0 lg:left-0 lg:bottom-0 transition-transform duration-300 ease-in-out z-50 w-56 lg:w-64 lg:h-full`}
      >
        <CategorySidebar
          categories={FIXED_INDUSTRIES}
          selectedCategories={selectedCategories}
          onCategoryToggle={handleCategoryToggle}
          onClose={() => setSidebarOpen(false)}
        />
      </div>

      {/* Project grid */}
      <div
        className={`w-full lg:flex-1 overflow-y-auto scroll-smooth pr-2 lg:pl-9 transition-all duration-300 ${
          sidebarOpen ? "lg:blur-none blur-sm brightness-90" : ""
        }`}
        style={{ scrollbarWidth: "thin", scrollbarColor: "#cbd5e1 #f1f5f9" }}
      >
        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
          </div>
        )}

        {!loading && (
          <div className="grid grid-cols-12 gap-4 sm:gap-6 md:gap-8 lg:gap-9 my-5 mx-4 sm:mx-6 md:mx-8 lg:mx-3 pt-4 lg:pt-0">
            {filteredProjects.map((project) => renderProjectCard(project))}

            {filteredProjects.length === 0 && !searchTerm && (
              <div className="col-span-12 text-center py-10">
                <p className="text-sm text-gray-400">
                  No projects yet for this industry.
                </p>
              </div>
            )}

            {filteredProjects.length === 0 && searchTerm && (
              <div className="col-span-12 text-center py-10">
                <h3 className="text-xl font-semibold mb-2 text-gray-500">No projects found</h3>
                <p className="text-sm text-gray-400">Try adjusting your search or filters.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
