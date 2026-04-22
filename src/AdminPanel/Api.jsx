/**
 * src/AdminPanel/Api.jsx
 * CHANGED: All fetch calls now include Authorization: Bearer <keycloak_token>
 *          via the authHeaders() helper from keycloak.js.
 *          API_BASE_URL still reads from ENDPOINTS.ADMIN_API (endpoints.js).
 *          All other logic is unchanged.
 */
import { ENDPOINTS } from "../config/endpoints";
import { authHeaders } from "../config/keycloak.js";

const API_BASE_URL = ENDPOINTS.ADMIN_API;

// ── helpers ───────────────────────────────────────────────────────────────────

const jsonHeaders = () => authHeaders();  // includes Content-Type + Bearer token

// ── Read ──────────────────────────────────────────────────────────────────────

export const fetchData = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/admin/projects`, {
      method:  "GET",
      headers: jsonHeaders(),
    });
    const json = await response.json();
    if (json?.status_code === 200 && json?.success && Array.isArray(json?.projects)) {
      return transformCosmosData(json.projects);
    }
    return [];
  } catch (err) {
    console.error("fetchData error:", err);
    return [];
  }
};

export const fetchAllIndustries = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/admin/projects/industries`, {
      method:  "GET",
      headers: jsonHeaders(),
    });
    const json = await response.json();
    return json?.industries || [];
  } catch {
    return [];
  }
};

export const fetchGlobalIndustries = fetchAllIndustries;

export const fetchAllKeywords = async () => {
  const projects = await fetchData();
  return Array.from(
    new Set(
      projects
        .flatMap((project) => project?.search_keywords || project?.keywords || [])
        .filter(Boolean)
        .map((keyword) => String(keyword).trim())
        .filter(Boolean)
    )
  );
};

// ── Create / update ───────────────────────────────────────────────────────────

export const handleSave = async (projectData) => {
  const response = await fetch(`${API_BASE_URL}/admin/projects`, {
    method:  "POST",
    headers: jsonHeaders(),
    body:    JSON.stringify({ action: "create-project", ...projectData }),
  });
  return response.json();
};

export const createProject = handleSave;

export const addGlobalIndustry = async (industryName) => {
  const response = await fetch(`${API_BASE_URL}/admin/projects/industries`, {
    method:  "POST",
    headers: jsonHeaders(),
    body:    JSON.stringify({ action: "add-global-industry", industry_name: industryName }),
  });
  return response.json();
};

export const updateProjectFields = async (title, fields) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "update-fields", ...fields }),
    }
  );
  return response.json();
};

export const updateProjectStatus = async (title, status) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "update-status", status }),
    }
  );
  return response.json();
};

export const updateProjectsOrder = async (projectIds) => {
  const response = await fetch(`${API_BASE_URL}/admin/projects`, {
    method:  "POST",
    headers: jsonHeaders(),
    body:    JSON.stringify({ action: "update-order", project_ids: projectIds }),
  });
  return response.json();
};

// ── Delete ────────────────────────────────────────────────────────────────────

export const deleteProject = async (title) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "DELETE",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "delete-project" }),
    }
  );
  return response.json();
};

export const deleteImages = async (title, imageUrls) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "DELETE",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "delete-images", image_urls: imageUrls }),
    }
  );
  return response.json();
};

// ── Image upload (2-step SAS flow) ────────────────────────────────────────────

export const uploadProjectImage = async (title, file) => {
  // Step 1: get SAS URL from backend
  const sasRes  = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({
        action:    "get-upload-url",
        filename:  file.name,
        file_type: file.type,
      }),
    }
  );
  const sasJson = await sasRes.json();
  if (!sasJson.success) throw new Error(sasJson.error || "Failed to get upload URL");

  const { upload_url, blob_name, content_type, final_url } = sasJson;

  // Step 2: PUT directly to Azure Blob Storage (no auth header — SAS token is in URL)
  const putRes = await fetch(upload_url, {
    method:  "PUT",
    headers: { "x-ms-blob-type": "BlockBlob", "Content-Type": content_type },
    body:    file,
  });
  if (!putRes.ok) throw new Error(`Blob upload failed: ${putRes.status}`);

  // Step 3: tell backend to record the URL
  const updateRes  = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "update-media-url", blob_name }),
    }
  );
  const updateJson = await updateRes.json();
  if (!updateJson.success) throw new Error(updateJson.error || "Failed to save image URL");
  return { success: true, image_url: final_url };
};

export const uploadIndustryMedia = async (title, industryName, file) => {
  const sasRes  = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({
        action:        "get-upload-url",
        industry_name: industryName,
        filename:      file.name,
        file_type:     file.type,
      }),
    }
  );
  const sasJson = await sasRes.json();
  if (!sasJson.success) throw new Error(sasJson.error || "Failed to get upload URL");

  const { upload_url, blob_name, content_type, final_url } = sasJson;
  const putRes = await fetch(upload_url, {
    method:  "PUT",
    headers: { "x-ms-blob-type": "BlockBlob", "Content-Type": content_type },
    body:    file,
  });
  if (!putRes.ok) throw new Error(`Blob upload failed: ${putRes.status}`);

  const updateRes  = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({
        action:        "update-media-url",
        blob_name,
        industry_name: industryName,
      }),
    }
  );
  const updateJson = await updateRes.json();
  if (!updateJson.success) throw new Error(updateJson.error || "Failed to save media URL");
  return { success: true, media_url: final_url };
};

export const uploadImages = async (title, files) => {
  const uploads = await Promise.all((files || []).map((file) => uploadProjectImage(title, file)));
  return { success: true, uploads };
};

export const uploadGif = uploadIndustryMedia;

// ── Industries ────────────────────────────────────────────────────────────────

export const addIndustry = async (title, industryData) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "add-industry", industry: industryData }),
    }
  );
  return response.json();
};

export const updateIndustry = async (title, industryIndex, industryData) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({
        action:          "update-industry",
        industry_index:  industryIndex,
        industry:        industryData,
      }),
    }
  );
  return response.json();
};

export const deleteIndustry = async (title, industryIndex, industryName) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "DELETE",
      headers: jsonHeaders(),
      body:    JSON.stringify({
        action:          "delete-industry",
        industry_index:  industryIndex,
        industry_name:   industryName,
      }),
    }
  );
  return response.json();
};

export const deleteIndustryGif = async (title, industryIndex, industryName) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "DELETE",
      headers: jsonHeaders(),
      body:    JSON.stringify({
        action:          "delete-gif",
        industry_index:  industryIndex,
        industry_name:   industryName,
      }),
    }
  );
  return response.json();
};

// ── Stakeholders ──────────────────────────────────────────────────────────────

export const addStakeholder = async (title, email) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "add-stakeholder", stakeholder_email: email }),
    }
  );
  return response.json();
};

export const removeStakeholder = async (title, email) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "remove-stakeholder", stakeholder_email: email }),
    }
  );
  return response.json();
};

// ── Infrastructure ────────────────────────────────────────────────────────────

export const deployInfrastructure = async (title) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "deploy-infrastructure" }),
    }
  );
  return response.json();
};

export const stopInfrastructure = async (title) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "stop-infrastructure" }),
    }
  );
  return response.json();
};

export const getDeploymentStatus = async (title) => {
  const response = await fetch(
    `${API_BASE_URL}/admin/projects/${encodeURIComponent(title)}`,
    {
      method:  "POST",
      headers: jsonHeaders(),
      body:    JSON.stringify({ action: "get-deployment-status" }),
    }
  );
  return response.json();
};

// ── Data transformer ──────────────────────────────────────────────────────────

const transformCosmosData = (projects) => {
  if (!Array.isArray(projects)) return [];
  return projects.map((item) => {
    let cardImage = "";
    const processedIndustries = [];
    const industryNames       = [];

    if (Array.isArray(item?.industry)) {
      item.industry.forEach((ind) => {
        if (!ind || typeof ind !== "object") return;
        const industryName = String(ind?.industry_name || "");
        if (!industryName) return;

        industryNames.push(industryName);
        const gifUrl = ind?.demo_gif || ind?.gif || null;

        processedIndustries.push({
          name:                industryName,
          industry_name:       industryName,
          problemStatement:    String(ind?.problem_statement  || ""),
          solution:            String(ind?.solution            || ""),
          marketingLine:       String(ind?.marketing_headline  || ""),
          description:         String(ind?.description         || ""),
          industryDescription: String(ind?.industry_description || ""),
          gif:                 gifUrl,
          demo_gif:            gifUrl,
        });

        if (!cardImage && gifUrl && gifUrl.trim() && gifUrl !== "null") {
          cardImage = String(gifUrl);
        }
      });
    }

    if (!cardImage) {
      cardImage = Array.isArray(item?.images) && item.images.length > 0
        ? String(item.images[0]) : "";
    }

    return {
      id:                   String(item?.title || ""),
      title:                String(item?.title || ""),
      description:          String(item?.description  || ""),
      cardImage,
      industries:           industryNames,
      industry:             processedIndustries,
      images:               Array.isArray(item?.images) ? item.images : [],
      youtube_link:         String(item?.youtube_link  || ""),
      category:             Array.isArray(item?.category) ? item.category : [],
      status:               String(item?.status || "InProgress"),
      display_order:        Number(item?.display_order ?? 999),
      path:                 String(item?.path || ""),
      Project_stakeholders: Array.isArray(item?.Project_stakeholders)
                              ? item.Project_stakeholders : [],
      Primary_industry:     String(item?.Primary_industry || ""),
      search_keywords:      Array.isArray(item?.search_keywords)
                              ? item.search_keywords : [],
      deploy_infrastructure: item?.deploy_infrastructure || {},
    };
  });
};
