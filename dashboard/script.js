// ==================== STORAGE KEYS ====================
const STORAGE_KEYS = {
  ISSUES: "civicvoice_my_issues",
  RAW_REPORTS: "civicVoiceReports",
};

const DAILY_LIMIT = 5;

// ==================== ELEMENTS ====================
const issuesList = document.getElementById("myIssuesList");
const statusFilter = document.getElementById("statusFilter");
const sortSelect = document.getElementById("sortSelect");
const searchInput = document.getElementById("searchInput");
const activityFeed = document.getElementById("activityFeed");
const resetMapBtn = document.getElementById("resetMapBtn");
const notifBtn = document.getElementById("notifBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const toastContainer = document.getElementById("toastContainer");
const mapFilterPills = document.getElementById("mapFilterPills");

const totalCountEl = document.getElementById("totalCount");
const pendingCountEl = document.getElementById("pendingCount");
const progressCountEl = document.getElementById("progressCount");
const resolvedCountEl = document.getElementById("resolvedCount");
const totalUpvotesEl = document.getElementById("totalUpvotes");
const resolutionRateEl = document.getElementById("resolutionRate");
const quotaTextEl = document.getElementById("quotaText");
const quotaFillEl = document.getElementById("quotaFill");
const chartEmptyMsg = document.getElementById("chartEmptyMsg");
const chartCenterText = document.getElementById("chartCenterText");
const chartTotalNum = document.getElementById("chartTotalNum");

// Modal Elements
const issueModal = document.getElementById("issueModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const copyIdBtn = document.getElementById("copyIdBtn");

// ==================== INITIAL DATA (Backend-Ready) ====================
const DEFAULT_ISSUES = [
  {
    id: "CV-2041",
    title: "Broken Streetlight near City Centre Gate",
    category: "Broken Streetlight",
    department: "Municipal Electricity Dept",
    location: "City Centre, Ward 14, Durgapur",
    coords: [23.5367, 87.3025],
    desc: "Two consecutive streetlamps have been non-functional for 5 days, making the crosswalk unsafe at night.",
    status: "In Progress",
    upvotes: 18,
    upvoted: false,
    upvotedByMe: false,
    authorId: "other-user",
    date: "17 Dec 2026",
    timestamp: 1765929600000,
    eta: "20 Dec 2026",
    remark: "Field electrician assigned. Replacement LED fixtures dispatched from Ward 14 depot.",
  },
  {
    id: "CV-2038",
    title: "Overflowing Garbage Vat on Main Road",
    category: "Garbage Accumulation",
    department: "Sanitation & Waste Management",
    location: "Benachity Market, Ward 14",
    coords: [23.5488, 87.2912],
    desc: "Municipal bin has not been cleared since Tuesday morning, causing foul smell near the bus stop.",
    status: "Pending",
    upvotes: 11,
    upvoted: false,
    upvotedByMe: false,
    authorId: "other-user",
    date: "16 Dec 2026",
    timestamp: 1765843200000,
    eta: "21 Dec 2026",
    remark: "Grievance logged and queued for morning sanitation truck routing.",
  },
  {
    id: "CV-2031",
    title: "Water Pipeline Leakage near Park Lane",
    category: "Water Leakage",
    department: "PHE Water Supply Dept",
    location: "Bidhannagar Sector 2A",
    coords: [23.5245, 87.3352],
    desc: "Continuous clean water leakage from underground supply pipe flooding the footpath.",
    status: "Resolved",
    upvotes: 24,
    upvoted: false,
    upvotedByMe: false,
    authorId: "other-user",
    date: "12 Dec 2026",
    timestamp: 1765497600000,
    eta: "Completed",
    remark: "Damaged joint valve replaced and pressure-tested. Area cleared.",
  },
];

const RECENT_ACTIVITIES = [
  {
    icon: "fa-wrench",
    style: "act-teal",
    text: "<strong>Electricity Dept</strong> marked <strong>#CV-2041</strong> as In Progress.",
    time: "2 hours ago",
  },
  {
    icon: "fa-arrow-up",
    style: "act-amber",
    text: "<strong>6 citizens</strong> upvoted your report <strong>#CV-2038</strong>.",
    time: "5 hours ago",
  },
  {
    icon: "fa-circle-check",
    style: "act-teal",
    text: "<strong>Water Supply Dept</strong> resolved <strong>#CV-2031</strong>.",
    time: "2 days ago",
  },
];

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeStatus(raw) {
  const val = String(raw || "").toLowerCase();
  if (val.includes("progress")) return "In Progress";
  if (val.includes("resolv") || val.includes("close")) return "Resolved";
  return "Pending";
}

function normalizeDashboardIssue(raw, index = 0) {
  const coords = Array.isArray(raw.coords)
    ? raw.coords
    : raw.authorityCoords && raw.authorityCoords.lat && raw.authorityCoords.lng
      ? [Number(raw.authorityCoords.lat), Number(raw.authorityCoords.lng)]
      : null;

  const isUpvoted = Boolean(raw.upvoted ?? raw.upvotedByMe ?? false);

  return {
    id: raw.id || `CV-${3000 + index}`,
    title: raw.title || "Civic Grievance",
    category: raw.category || "General Civic Amenities",
    department: raw.department || "Municipal Authority",
    location: raw.ward ? `${raw.location} (${raw.ward})` : raw.location || "Local Area",
    coords,
    desc: raw.desc || raw.description || "",
    status: normalizeStatus(raw.status),
    upvotes: Number(raw.upvotes ?? raw.votes ?? 0),
    upvoted: isUpvoted,
    upvotedByMe: isUpvoted,
    authorId: raw.authorId || "you",
    date:
      raw.date ||
      new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    timestamp: Number(raw.timestamp) || Date.now() + index,
    eta: raw.eta || "Under Review",
    remark:
      raw.remark ||
      "Your report has been received and is awaiting officer assignment.",
  };
}

function loadAndSyncIssues() {
  let issues = readJSON(STORAGE_KEYS.ISSUES, null);
  if (!Array.isArray(issues) || issues.length === 0) {
    issues = DEFAULT_ISSUES.map((item, idx) => normalizeDashboardIssue(item, idx));
  } else {
    issues = issues.map((item, idx) => normalizeDashboardIssue(item, idx));
  }

  const rawReports = readJSON(STORAGE_KEYS.RAW_REPORTS, []);
  const existingIds = new Set(issues.map((i) => i.id));

  if (Array.isArray(rawReports)) {
    rawReports.forEach((rep, idx) => {
      if (!rep || !rep.id || existingIds.has(rep.id)) return;
      issues.unshift(normalizeDashboardIssue(rep, idx));
      existingIds.add(rep.id);
    });
  }

  localStorage.setItem(STORAGE_KEYS.ISSUES, JSON.stringify(issues));
  return issues;
}

function getTodayKey() {
  const today = new Date();
  return `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
}

function updateDailyQuotaUI() {
  if (!quotaTextEl || !quotaFillEl) return;
  const rawReports = readJSON(STORAGE_KEYS.RAW_REPORTS, []);
  const todayKey = getTodayKey();
  const usedToday = Array.isArray(rawReports)
    ? rawReports.filter((r) => r && r.dateKey === todayKey).length
    : 0;
  const remaining = Math.max(0, DAILY_LIMIT - usedToday);
  const pct = Math.round((remaining / DAILY_LIMIT) * 100);

  quotaTextEl.textContent = `${remaining} / ${DAILY_LIMIT}`;
  quotaFillEl.style.width = `${pct}%`;
}

let myIssues = loadAndSyncIssues();

let pieChart = null;
let activeMapFilter = "all";
let activeModalId = "";
const mapMarkers = {};

// ==================== TOAST HELPER ====================
function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i class="fa-solid ${
    type === "success" ? "fa-circle-check" : "fa-triangle-exclamation"
  }"></i><span>${message}</span>`;
  toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

// ==================== SMOOTH COUNTER ANIMATION ====================
function animateValue(el, target, suffix = "") {
  let current = 0;
  const step = Math.max(1, Math.ceil(target / 16));
  const timer = setInterval(() => {
    current += step;
    if (current >= target) {
      el.textContent = `${target}${suffix}`;
      clearInterval(timer);
    } else {
      el.textContent = `${current}${suffix}`;
    }
  }, 20);
}

// ==================== CLEAN PREMIUM LEAFLET MAP ====================
const DEFAULT_CENTER = [23.5367, 87.3119];
const map = L.map("issueMap").setView(DEFAULT_CENTER, 13);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
  maxZoom: 19,
}).addTo(map);

function getStatusColor(status) {
  if (status === "Pending") return "#f59e0b";
  if (status === "In Progress") return "#2dd4bf";
  return "#0f766e";
}

function renderMapPins(filterStatus = "all") {
  Object.values(mapMarkers).forEach((m) => map.removeLayer(m));
  Object.keys(mapMarkers).forEach((k) => delete mapMarkers[k]);

  const bounds = [];
  myIssues
    .filter((i) => filterStatus === "all" || i.status === filterStatus)
    .forEach((issue) => {
      if (!issue.coords) return;
      bounds.push(issue.coords);

      const marker = L.circleMarker(issue.coords, {
        radius: 10,
        fillColor: getStatusColor(issue.status),
        color: "#04262b",
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.92,
      })
        .addTo(map)
        .bindPopup(
          `<div style="font-family: 'Plus Jakarta Sans', sans-serif;">
            <strong style="color:#04262b;">#${issue.id}: ${issue.title}</strong><br/>
            <span style="font-size:12px;color:#526b6f;">${issue.location}</span><br/>
            <strong style="font-size:12px;">Status:</strong> ${issue.status}
          </div>`
        );

      mapMarkers[issue.id] = marker;
    });

  if (bounds.length > 1) {
    map.fitBounds(bounds, { padding: [40, 40] });
  } else if (bounds.length === 1) {
    map.setView(bounds[0], 15);
  }
}

mapFilterPills.addEventListener("click", (e) => {
  const btn = e.target.closest(".map-pill");
  if (!btn) return;
  document.querySelectorAll(".map-pill").forEach((p) => p.classList.remove("active"));
  btn.classList.add("active");
  activeMapFilter = btn.dataset.status;
  renderMapPins(activeMapFilter);
});

resetMapBtn.addEventListener("click", () => {
  renderMapPins(activeMapFilter);
});

window.focusOnMap = function (id) {
  const marker = mapMarkers[id];
  if (!marker) {
    showToast("Switch map filter to 'All' to view this pin.", "error");
    return;
  }
  map.flyTo(marker.getLatLng(), 15, { duration: 0.8 });
  marker.openPopup();
  document.getElementById("issueMap").scrollIntoView({ behavior: "smooth", block: "center" });
};

// ==================== PIE CHART (CHART.JS) ====================
function updatePieChart(pending, progress, resolved) {
  const total = pending + progress + resolved;
  const ctx = document.getElementById("statusPieChart").getContext("2d");

  chartTotalNum.textContent = total;

  if (total === 0) {
    chartEmptyMsg.style.display = "block";
    chartCenterText.style.display = "none";
    if (pieChart) {
      pieChart.destroy();
      pieChart = null;
    }
    return;
  }

  chartEmptyMsg.style.display = "none";
  chartCenterText.style.display = "block";

  if (pieChart) {
    pieChart.data.datasets[0].data = [pending, progress, resolved];
    pieChart.update();
    return;
  }

  pieChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Pending", "In Progress", "Resolved"],
      datasets: [
        {
          data: [pending, progress, resolved],
          backgroundColor: ["#f59e0b", "#2dd4bf", "#0f766e"],
          borderColor: "#ffffff",
          borderWidth: 3,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "68%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#04262b",
            font: { family: "Plus Jakarta Sans", size: 11, weight: "700" },
            padding: 14,
            usePointStyle: true,
          },
        },
      },
    },
  });
}

// ==================== STATS & ACTIVITY FEED ====================
function updateStats(animate = false) {
  const total = myIssues.length;
  const pending = myIssues.filter((i) => i.status === "Pending").length;
  const progress = myIssues.filter((i) => i.status === "In Progress").length;
  const resolved = myIssues.filter((i) => i.status === "Resolved").length;
  const upvotes = myIssues.reduce((sum, i) => sum + (i.upvotes || 0), 0);
  const rate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  if (animate) {
    animateValue(totalCountEl, total);
    animateValue(pendingCountEl, pending);
    animateValue(progressCountEl, progress);
    animateValue(resolvedCountEl, resolved);
    animateValue(totalUpvotesEl, upvotes);
    animateValue(resolutionRateEl, rate, "%");
  } else {
    totalCountEl.textContent = total;
    pendingCountEl.textContent = pending;
    progressCountEl.textContent = progress;
    resolvedCountEl.textContent = resolved;
    totalUpvotesEl.textContent = upvotes;
    resolutionRateEl.textContent = `${rate}%`;
  }

  updatePieChart(pending, progress, resolved);
  updateDailyQuotaUI();
}

function renderActivityFeed() {
  activityFeed.innerHTML = RECENT_ACTIVITIES.map(
    (act) => `
      <li class="activity-item">
        <div class="activity-icon ${act.style}">
          <i class="fa-solid ${act.icon}"></i>
        </div>
        <div class="activity-text">
          ${act.text}
          <span class="activity-time">${act.time}</span>
        </div>
      </li>
    `
  ).join("");
}

// ==================== LIVE UPVOTE TOGGLE ====================
window.toggleUpvote = function (id) {
  const issue = myIssues.find((i) => i.id === id);
  if (!issue) return;
  if (issue.authorId === "you") {
    showToast("You cannot upvote your own complaint.", "error");
    return;
  }

  issue.upvoted = !issue.upvoted;
  issue.upvotedByMe = issue.upvoted;
  issue.upvotes = Math.max(0, (issue.upvotes || 0) + (issue.upvoted ? 1 : -1));

  localStorage.setItem(STORAGE_KEYS.ISSUES, JSON.stringify(myIssues));
  updateStats(false);
  renderIssues();
  showToast(issue.upvoted ? `Boosted priority for #${id}!` : `Removed upvote from #${id}.`);
};

// ==================== ISSUE DETAIL MODAL ====================
window.openIssueModal = function (id) {
  const issue = myIssues.find((i) => i.id === id);
  if (!issue) return;

  activeModalId = `#${issue.id}`;
  const statusClass =
    issue.status === "Pending"
      ? "status-pending"
      : issue.status === "In Progress"
        ? "status-progress"
        : "status-resolved";

  document.getElementById("modalId").textContent = activeModalId;
  document.getElementById("modalTitle").textContent = issue.title;
  document.getElementById("modalDesc").textContent = issue.desc;
  document.getElementById("modalLocation").textContent = issue.location;
  document.getElementById("modalDept").textContent = issue.department || "Municipal Authority";
  document.getElementById("modalDate").textContent = issue.date;
  document.getElementById("modalEta").textContent = issue.eta || "Under Review";
  document.getElementById("modalRemark").textContent =
    issue.remark || "Your report has been received and is awaiting officer assignment.";

  document.getElementById("modalBadges").innerHTML = `
    <span class="status-badge ${statusClass}">${issue.status}</span>
    <span class="btn-upvote"><i class="fa-solid fa-arrow-up"></i> ${issue.upvotes || 0} Upvotes</span>
    <span class="btn-upvote"><i class="fa-solid fa-tag"></i> ${issue.category}</span>
  `;

  const isProgress = issue.status === "In Progress";
  const isResolved = issue.status === "Resolved";

  document.getElementById("modalTimeline").innerHTML = `
    <li class="vt-step done">Grievance Registered (${issue.date})</li>
    <li class="vt-step ${isProgress || isResolved ? "done" : "active"}">Routed to ${issue.department || "Ward Authority"}</li>
    <li class="vt-step ${isResolved ? "done" : isProgress ? "active" : ""}">Field Inspection &amp; Resolution Work</li>
    <li class="vt-step ${isResolved ? "done" : ""}">Issue Verified &amp; Closed</li>
  `;

  issueModal.hidden = false;
};

copyIdBtn.addEventListener("click", () => {
  navigator.clipboard.writeText(activeModalId);
  showToast(`Copied ${activeModalId} to clipboard!`);
});

closeModalBtn.addEventListener("click", () => (issueModal.hidden = true));
issueModal.addEventListener("click", (e) => {
  if (e.target === issueModal) issueModal.hidden = true;
});

// ==================== EXPORT CSV ====================
function csvEscape(val) {
  return `"${String(val ?? "").replace(/"/g, '""')}"`;
}

exportCsvBtn.addEventListener("click", () => {
  const headers = ["ID", "Title", "Category", "Location", "Status", "Upvotes", "Date"];
  const rows = myIssues.map((i) => [
    csvEscape(i.id),
    csvEscape(i.title),
    csvEscape(i.category),
    csvEscape(i.location),
    csvEscape(i.status),
    i.upvotes || 0,
    csvEscape(i.date),
  ]);
  const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "CivicVoice_My_Reports.csv";
  link.click();
  URL.revokeObjectURL(url);
  showToast("Downloaded CivicVoice_My_Reports.csv!");
});

// ==================== RENDER ISSUES ====================
function renderIssues() {
  const filter = statusFilter.value;
  const sortBy = sortSelect.value;
  const query = searchInput.value.trim().toLowerCase();

  let filtered = myIssues.filter((issue) => {
    const matchesStatus = filter === "all" || issue.status === filter;
    const matchesSearch =
      !query ||
      issue.title.toLowerCase().includes(query) ||
      issue.location.toLowerCase().includes(query) ||
      issue.id.toLowerCase().includes(query) ||
      issue.category.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  if (sortBy === "upvotes") {
    filtered.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
  } else {
    filtered.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }

  if (filtered.length === 0) {
    issuesList.innerHTML = `
      <div class="empty-state">
        <i class="fa-regular fa-folder-open"></i>
        <p>No matching issues found.</p>
      </div>
    `;
    return;
  }

  issuesList.innerHTML = filtered
    .map((issue) => {
      const statusClass =
        issue.status === "Pending"
          ? "status-pending"
          : issue.status === "In Progress"
            ? "status-progress"
            : "status-resolved";

      const isOwn = issue.authorId === "you";
      const step1 = "done";
      const step2 =
        issue.status === "In Progress"
          ? "active"
          : issue.status === "Resolved"
            ? "done"
            : "";
      const step3 = issue.status === "Resolved" ? "done" : "";

      return `
        <article class="issue-item">
          <div class="issue-top">
            <span class="issue-id">#${issue.id}</span>
            <div class="issue-badges">
              <button
                class="btn-upvote ${issue.upvoted ? "upvoted" : ""}"
                onclick="toggleUpvote('${issue.id}')"
                ${isOwn ? "disabled title='You cannot upvote your own complaint'" : "title='Boost priority'"}
              >
                <i class="fa-solid fa-arrow-up"></i> ${issue.upvotes || 0}
              </button>
              <span class="status-badge ${statusClass}">${issue.status}</span>
            </div>
          </div>

          <h4>${issue.title}</h4>
          <p class="issue-desc">${issue.desc}</p>

          <div>
            <div class="step-tracker">
              <div class="step ${step1}"></div>
              <div class="step ${step2}"></div>
              <div class="step ${step3}"></div>
            </div>
            <div class="step-labels">
              <span>Reported</span>
              <span>In Progress</span>
              <span>Resolved</span>
            </div>
          </div>

          <div class="issue-meta">
            <span><i class="fa-solid fa-location-dot"></i> ${issue.location}</span>
            <div class="card-btn-group">
              ${
                issue.coords
                  ? `<button class="btn-card-action" onclick="focusOnMap('${issue.id}')">
                       <i class="fa-solid fa-map-pin"></i> Locate
                     </button>`
                  : ""
              }
              <button class="btn-card-action btn-details" onclick="openIssueModal('${issue.id}')">
                <i class="fa-regular fa-eye"></i> Details
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

// ==================== LISTENERS & INIT ====================
statusFilter.addEventListener("change", renderIssues);
sortSelect.addEventListener("change", renderIssues);
searchInput.addEventListener("input", renderIssues);

notifBtn.addEventListener("click", () => {
  document.getElementById("activitySection").scrollIntoView({ behavior: "smooth", block: "center" });
});

window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEYS.ISSUES || e.key === STORAGE_KEYS.RAW_REPORTS) {
    myIssues = loadAndSyncIssues();
    updateStats(false);
    renderMapPins(activeMapFilter);
    renderIssues();
  }
});

updateStats(true);
renderActivityFeed();
renderMapPins();
renderIssues();