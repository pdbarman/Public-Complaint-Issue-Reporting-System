const API_BASE_URL = "http://localhost:3000";
const TOKEN_STORAGE_KEY = "civicvoice_token";

function getAuthToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

function normalizeStatus(raw) {
  const val = String(raw || "").toLowerCase();
  if (val.includes("progress")) return "In Progress";
  if (val.includes("resolv") || val.includes("close")) return "Resolved";
  return "Pending";
}

function normalizeDashboardIssue(raw, index = 0) {
  const mongoId = raw._id || raw.id || `CV-${3000 + index}`;
  const displayId = raw.complaintId || raw.id || mongoId;

  const coords = Array.isArray(raw.coords)
    ? raw.coords
    : Array.isArray(raw.location?.coordinates) && raw.location.coordinates.length === 2
      ? [Number(raw.location.coordinates[1]), Number(raw.location.coordinates[0])]
      : raw.authorityCoords && raw.authorityCoords.lat && raw.authorityCoords.lng
        ? [Number(raw.authorityCoords.lat), Number(raw.authorityCoords.lng)]
        : null;

  const latestTimeline =
    Array.isArray(raw.timeline) && raw.timeline.length > 0
      ? raw.timeline[raw.timeline.length - 1]
      : null;

  const isUpvoted = Boolean(raw.upvoted ?? raw.upvotedByMe ?? false);
  const createdAtDate = raw.createdAt ? new Date(raw.createdAt) : new Date();

  return {
    id: displayId,
    _id: mongoId,
    title: raw.title || "Civic Grievance",
    category: raw.category || "other",
    department:
      raw.department?.name ||
      raw.department ||
      "Municipal Authority",
    location:
      raw.location?.address
        ? raw.location.city
          ? `${raw.location.address}, ${raw.location.city}`
          : raw.location.address
        : raw.ward
          ? `${raw.location} (${raw.ward})`
          : raw.location || "Local Area",
    coords,
    desc: raw.desc || raw.description || "",
    status: normalizeStatus(raw.status),
    rawStatus: raw.status || "pending",
    upvotes: Number(raw.upvotes ?? raw.votes ?? 0),
    upvoted: isUpvoted,
    upvotedByMe: isUpvoted,
    authorId: raw.authorId || "you",
    imageUrl: raw.image?.url || "",
    timeline: Array.isArray(raw.timeline) ? raw.timeline : [],
    date:
      raw.date ||
      createdAtDate.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    timestamp: Number(raw.timestamp) || createdAtDate.getTime() || Date.now() + index,
    eta: raw.eta || (normalizeStatus(raw.status) === "Resolved" ? "Completed" : "Under Review"),
    remark:
      latestTimeline?.message ||
      raw.remark ||
      "Your report has been received and is awaiting officer assignment.",
  };
}

async function fetchMyComplaintsFromAPI() {
  const token = getAuthToken();

  if (!token) {
    showToast("No login token found. Showing local/default items.", "error");
    return loadLocalFallbackIssues();
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/complaints/my?page=1&limit=50`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      showToast(data.message || "Could not load complaints from server.", "error");
      return loadLocalFallbackIssues();
    }

    const mapped = Array.isArray(data.complaints)
      ? data.complaints.map((item, idx) => normalizeDashboardIssue(item, idx))
      : [];

    localStorage.setItem(STORAGE_KEYS.ISSUES, JSON.stringify(mapped));
    return mapped;
  } catch (err) {
    console.error("Failed to fetch /api/complaints/my:", err);
    showToast("Backend unreachable. Showing cached/default items.", "error");
    return loadLocalFallbackIssues();
  }
}

function loadLocalFallbackIssues() {
  const issues = readJSON(STORAGE_KEYS.ISSUES, null);
  if (Array.isArray(issues) && issues.length > 0) {
    return issues.map((item, idx) => normalizeDashboardIssue(item, idx));
  }
  return DEFAULT_ISSUES.map((item, idx) => normalizeDashboardIssue(item, idx));
}

async function initDashboard() {
  myIssues = await fetchMyComplaintsFromAPI();
  updateStats(true);
  renderActivityFeed();
  renderMapPins(activeMapFilter);
  renderIssues();
}

initDashboard();