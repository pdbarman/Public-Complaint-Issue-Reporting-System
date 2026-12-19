// ==================== STORAGE KEYS & RULES ====================
const STORAGE_KEYS = {
    ISSUES: "civicvoice_my_issues",
    RAW_REPORTS: "civicVoiceReports",
    LOCATION: "civicvoice_selected_location",
    LEADERBOARD_BASE: "civicvoice_leaderboard_base",
    AWARDED_REPORTS: "civicvoice_awarded_reports"
};

const CURRENT_USER = {
    id: "you",
    name: "You",
    area: "Narendrapur"
};

const POINTS = {
    SUBMIT_COMPLAINT: 50,
    UPVOTE_GIVEN: 20,
    UPVOTE_RECEIVED: 10
};

// Optional backend hooks (replace endpoints when backend team is ready)
const BACKEND_CONFIG = {
    enabled: false,
    baseUrl: ""
};

const CATEGORY_LABELS = {
    roads: "Road Infrastructure & Surface Damage",
    water: "Potable Water Supply & Distribution",
    electricity: "Public Lighting & Electrical Distribution",
    sanitation: "Solid Waste Management & Sanitation",
    drainage: "Stormwater Drainage & Sewage",
    general: "General Civic Amenities"
};

const DEFAULT_LOCATION = {
    label: "Narendrapur, Rajpur Sonarpur (700103)",
    lat: 22.4446,
    lng: 88.3936
};

const DEFAULT_ISSUES = [
    {
        id: "CMP-1042",
        title: "Overflowing Garbage Bin Near Main Market Crossing",
        category: "sanitation",
        categoryLabel: CATEGORY_LABELS.sanitation,
        desc: "Garbage has not been cleared for the past 4 days near the vegetable market entrance, causing foul smell and stray animal menace.",
        location: "Station Road, Sector 4 Market, Rajpur Sonarpur (700103)",
        coords: [22.4465, 88.3962],
        status: "Pending",
        upvotes: 24,
        upvotedByMe: false,
        authorId: "ananya",
        authorName: "Ananya Sen",
        date: "Dec 17, 2026",
        timestamp: 1765929600000,
        scope: "area"
    },
    {
        id: "CMP-1041",
        title: "Three Consecutive Streetlights Not Working on MG Road",
        category: "electricity",
        categoryLabel: CATEGORY_LABELS.electricity,
        desc: "Streetlight poles #18, #19, and #20 are completely dark after 6 PM, making the pedestrian stretch unsafe at night.",
        location: "MG Road, Pole #18, Narendrapur (700103)",
        coords: [22.4422, 88.3911],
        status: "In Progress",
        upvotes: 19,
        upvotedByMe: false,
        authorId: "rohan",
        authorName: "Rohan Das",
        date: "Dec 16, 2026",
        timestamp: 1765843200000,
        scope: "monthly"
    },
    {
        id: "CMP-1040",
        title: "Underground Water Pipeline Leakage Flooding Lane",
        category: "water",
        categoryLabel: CATEGORY_LABELS.water,
        desc: "Clean drinking water was leaking continuously from a broken main valve near Green Park Avenue.",
        location: "Green Park Avenue, Block B, Rajpur Sonarpur",
        coords: [22.4491, 88.3894],
        status: "Resolved",
        upvotes: 37,
        upvotedByMe: false,
        authorId: "meera",
        authorName: "Meera Roy",
        date: "Dec 15, 2026",
        timestamp: 1765756800000,
        scope: "all-time"
    },
    {
        id: "CMP-1039",
        title: "Deep Potholes Causing Traffic Bottleneck Near Railway Gate",
        category: "roads",
        categoryLabel: CATEGORY_LABELS.roads,
        desc: "Multiple water-filled potholes right before the level crossing are slowing down two-wheelers and ambulances.",
        location: "Station Line Road, Durgapur (713209)",
        coords: [23.5367, 87.3025],
        status: "In Progress",
        upvotes: 41,
        upvotedByMe: false,
        authorId: "rohan",
        authorName: "Rohan Das",
        date: "Dec 14, 2026",
        timestamp: 1765670400000,
        scope: "all-time"
    }
];

const DEFAULT_LEADERBOARD_BASE = [
    {
        id: "ananya",
        name: "Ananya Sen",
        area: "Sector 4 Market",
        baseComplaints: 4,
        baseUpvotesGiven: 12,
        baseUpvotesReceived: 58,
        basePoints: 1020,
        scope: "area"
    },
    {
        id: "rohan",
        name: "Rohan Das",
        area: "MG Road",
        baseComplaints: 3,
        baseUpvotesGiven: 15,
        baseUpvotesReceived: 41,
        basePoints: 860,
        scope: "monthly"
    },
    {
        id: "you",
        name: "You",
        area: "Narendrapur",
        baseComplaints: 0,
        baseUpvotesGiven: 0,
        baseUpvotesReceived: 0,
        basePoints: 0,
        scope: "area"
    },
    {
        id: "meera",
        name: "Meera Roy",
        area: "Green Park Avenue",
        baseComplaints: 2,
        baseUpvotesGiven: 6,
        baseUpvotesReceived: 18,
        basePoints: 400,
        scope: "all-time"
    }
];

// ==================== SAFE JSON HELPERS ====================
function readJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
}

function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function normalizeCategoryKey(raw) {
    const val = String(raw || "").toLowerCase();
    if (val.includes("road") || val.includes("pothole")) return "roads";
    if (val.includes("water") || val.includes("pipeline")) return "water";
    if (val.includes("electric") || val.includes("light")) return "electricity";
    if (val.includes("sanit") || val.includes("garbage") || val.includes("waste")) return "sanitation";
    if (val.includes("drain") || val.includes("sewage")) return "drainage";
    return "general";
}

function normalizeStatus(raw) {
    const val = String(raw || "").toLowerCase();
    if (val.includes("progress")) return "In Progress";
    if (val.includes("resolv") || val.includes("close")) return "Resolved";
    return "Pending";
}

function formatStatusLabel(status) {
    if (status === "Pending") return "Pending Review";
    return status;
}

function extractAreaTokens(locationLabel) {
    return String(locationLabel || "")
        .toLowerCase()
        .replace(/[(),]/g, " ")
        .split(/\s+/)
        .filter((token) => token.length >= 4 && !["near", "ward", "road", "area"].includes(token));
}

// ==================== DATA SYNC & NORMALIZATION ====================
function normalizeIssue(raw, index = 0) {
    const category = normalizeCategoryKey(raw.category || raw.categoryLabel);
    const status = normalizeStatus(raw.status);
    const coords = Array.isArray(raw.coords)
        ? raw.coords
        : raw.authorityCoords && raw.authorityCoords.lat && raw.authorityCoords.lng
            ? [Number(raw.authorityCoords.lat), Number(raw.authorityCoords.lng)]
            : null;

    return {
        id: raw.id || `CMP-${2000 + index}`,
        title: raw.title || "Civic Grievance",
        category,
        categoryLabel: CATEGORY_LABELS[category] || raw.categoryLabel || "General Civic Amenities",
        desc: raw.desc || raw.description || "",
        location: raw.location || "Local Area",
        coords,
        status,
        upvotes: Number(raw.upvotes ?? raw.votes ?? 0),
        upvotedByMe: Boolean(raw.upvotedByMe ?? raw.upvoted ?? false),
        authorId: raw.authorId || CURRENT_USER.id,
        authorName: raw.authorName || CURRENT_USER.name,
        date: raw.date || new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        }),
        timestamp: Number(raw.timestamp) || Date.now() + index,
        scope: raw.scope || "area"
    };
}

function syncReportsFromFormAndStore() {
    let issues = readJSON(STORAGE_KEYS.ISSUES, null);
    if (!Array.isArray(issues) || issues.length === 0) {
        issues = DEFAULT_ISSUES.map((item, idx) => normalizeIssue(item, idx));
    } else {
        issues = issues.map((item, idx) => normalizeIssue(item, idx));
    }

    const rawReports = readJSON(STORAGE_KEYS.RAW_REPORTS, []);
    const awardedSet = new Set(readJSON(STORAGE_KEYS.AWARDED_REPORTS, []));
    const existingIds = new Set(issues.map((i) => i.id));
    let addedNewReport = false;

    rawReports.forEach((rep, idx) => {
        if (!rep || !rep.id || existingIds.has(rep.id)) return;

        const normalized = normalizeIssue(
            {
                id: rep.id,
                title: rep.title,
                category: rep.category,
                description: rep.description,
                location: rep.ward ? `${rep.location} (${rep.ward})` : rep.location,
                authorityCoords: rep.authorityCoords,
                status: "Pending",
                upvotes: 0,
                upvotedByMe: false,
                authorId: CURRENT_USER.id,
                authorName: CURRENT_USER.name,
                timestamp: Date.now() + idx,
                scope: "area"
            },
            idx
        );

        issues.unshift(normalized);
        existingIds.add(rep.id);
        addedNewReport = true;

        if (!awardedSet.has(rep.id)) {
            awardPointsToUser(CURRENT_USER.id, POINTS.SUBMIT_COMPLAINT);
            awardedSet.add(rep.id);
        }
    });

    writeJSON(STORAGE_KEYS.ISSUES, issues);
    writeJSON(STORAGE_KEYS.AWARDED_REPORTS, Array.from(awardedSet));

    if (addedNewReport) {
        renderAll();
    }

    return issues;
}

function getLeaderboardBase() {
    const saved = readJSON(STORAGE_KEYS.LEADERBOARD_BASE, null);
    if (!Array.isArray(saved) || saved.length === 0) {
        writeJSON(STORAGE_KEYS.LEADERBOARD_BASE, DEFAULT_LEADERBOARD_BASE);
        return DEFAULT_LEADERBOARD_BASE.map((u) => ({ ...u }));
    }
    return saved;
}

function awardPointsToUser(userId, delta) {
    const users = getLeaderboardBase();
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    target.basePoints = Math.max(0, (target.basePoints || 0) + delta);
    writeJSON(STORAGE_KEYS.LEADERBOARD_BASE, users);
}

// Optional backend sync hook (non-blocking)
async function syncWithBackend(endpoint, payload = null) {
    if (!BACKEND_CONFIG.enabled || !BACKEND_CONFIG.baseUrl) return null;
    try {
        const res = await fetch(`${BACKEND_CONFIG.baseUrl}${endpoint}`, {
            method: payload ? "POST" : "GET",
            headers: { "Content-Type": "application/json" },
            body: payload ? JSON.stringify(payload) : undefined
        });
        return res.ok ? await res.json() : null;
    } catch {
        return null;
    }
}

// ==================== STATE & DOM REFS ====================
let state = {
    location: readJSON(STORAGE_KEYS.LOCATION, DEFAULT_LOCATION),
    issues: syncReportsFromFormAndStore(),
    categoryFilter: "all",
    activeView: "home",
    leaderboardScope: "area",
    showAllAreasFallback: false
};

const els = {
    navLinks: document.querySelectorAll(".nav-link[data-view]"),
    viewPanels: document.querySelectorAll("[data-view-panel]"),
    currentLocationText: document.getElementById("currentLocationText"),
    detectLocationBtn: document.getElementById("detectLocationBtn"),
    pickerWrapper: document.getElementById("locationPickerWrapper"),
    manualLocationInput: document.getElementById("manualLocationInput"),
    searchLocationBtn: document.getElementById("searchLocationBtn"),
    useCurrentGpsBtn: document.getElementById("useCurrentGpsBtn"),
    saveLocationBtn: document.getElementById("saveLocationBtn"),
    closeLocationPickerBtn: document.getElementById("closeLocationPickerBtn"),
    pickerStatus: document.getElementById("locationPickerStatus"),
    categoryFilter: document.getElementById("categoryFilter"),
    feedSubtitle: document.getElementById("feedSubtitle"),
    complaintsFeed: document.getElementById("complaintsFeed"),
    breakdownList: document.getElementById("breakdownList"),
    localTotalCount: document.getElementById("localTotalCount"),
    localResolvedCount: document.getElementById("localResolvedCount"),
    leaderboardScope: document.getElementById("leaderboardScope"),
    leaderboardBody: document.getElementById("leaderboardBody")
};

// ==================== LEAFLET LOCATION PICKER ====================
let pickerMap = null;
let pickerMarker = null;
let draftLocation = { ...state.location };

function initLocationMap() {
    const mapEl = document.getElementById("locationPickerMap");
    if (!mapEl || typeof L === "undefined" || pickerMap) return;

    pickerMap = L.map(mapEl).setView([draftLocation.lat, draftLocation.lng], 13);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors"
    }).addTo(pickerMap);

    pickerMarker = L.marker([draftLocation.lat, draftLocation.lng], { draggable: true }).addTo(pickerMap);

    pickerMarker.on("dragend", async () => {
        const { lat, lng } = pickerMarker.getLatLng();
        await reverseGeocodePin(lat, lng);
    });

    pickerMap.on("click", async (e) => {
        const { lat, lng } = e.latlng;
        pickerMarker.setLatLng([lat, lng]);
        await reverseGeocodePin(lat, lng);
    });
}

async function reverseGeocodePin(lat, lng) {
    draftLocation.lat = Number(lat.toFixed(6));
    draftLocation.lng = Number(lng.toFixed(6));

    if (els.pickerStatus) {
        els.pickerStatus.textContent = "Pin placed! Fetching area name...";
    }

    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${draftLocation.lat}&lon=${draftLocation.lng}`
        );
        const data = await res.json();
        if (data && data.display_name) {
            const shortName = data.display_name.split(",").slice(0, 3).join(",").trim();
            draftLocation.label = shortName || data.display_name;
            if (els.manualLocationInput) els.manualLocationInput.value = draftLocation.label;
        }
        if (els.pickerStatus) {
            els.pickerStatus.textContent = "Location pin ready. Click Save Location to apply.";
        }
    } catch {
        if (els.pickerStatus) {
            els.pickerStatus.textContent = "Coordinates pinned. Enter a location name and click Save Location.";
        }
    }
}

function toggleLocationPicker(forceOpen = null) {
    if (!els.pickerWrapper || !els.detectLocationBtn) return;
    const isOpen = els.pickerWrapper.getAttribute("data-open") === "true";
    const nextOpen = forceOpen !== null ? forceOpen : !isOpen;

    draftLocation = { ...state.location };
    if (els.manualLocationInput) els.manualLocationInput.value = draftLocation.label;

    els.pickerWrapper.setAttribute("data-open", String(nextOpen));
    els.detectLocationBtn.setAttribute("aria-expanded", String(nextOpen));

    if (nextOpen) {
        initLocationMap();
        setTimeout(() => {
            if (pickerMap) {
                pickerMap.invalidateSize();
                pickerMap.setView([draftLocation.lat, draftLocation.lng], 13);
                pickerMarker?.setLatLng([draftLocation.lat, draftLocation.lng]);
            }
        }, 160);
    }
}

async function searchManualLocation() {
    const query = (els.manualLocationInput?.value || "").trim();
    if (!query) {
        if (els.pickerStatus) els.pickerStatus.textContent = "Please enter an area, street, or pincode first.";
        return;
    }

    draftLocation.label = query;
    if (els.pickerStatus) els.pickerStatus.textContent = `Searching map for "${query}"...`;

    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`
        );
        const results = await res.json();
        if (Array.isArray(results) && results.length > 0) {
            const lat = Number(results[0].lat);
            const lng = Number(results[0].lon);
            draftLocation.lat = lat;
            draftLocation.lng = lng;
            draftLocation.label = results[0].display_name.split(",").slice(0, 3).join(",").trim() || query;
            if (els.manualLocationInput) els.manualLocationInput.value = draftLocation.label;

            pickerMap?.setView([lat, lng], 15);
            pickerMarker?.setLatLng([lat, lng]);
            if (els.pickerStatus) els.pickerStatus.textContent = "Map updated. Click Save Location to apply.";
        } else if (els.pickerStatus) {
            els.pickerStatus.textContent = "Exact pin not found, but you can still save the typed location.";
        }
    } catch {
        if (els.pickerStatus) {
            els.pickerStatus.textContent = "Network issue — you can still save the typed location.";
        }
    }
}

function detectCurrentGps() {
    if (!navigator.geolocation) {
        if (els.pickerStatus) els.pickerStatus.textContent = "Geolocation is not supported by your browser.";
        return;
    }

    if (els.pickerStatus) els.pickerStatus.textContent = "Detecting current GPS location...";
    navigator.geolocation.getCurrentPosition(
        async (pos) => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            pickerMap?.setView([lat, lng], 16);
            pickerMarker?.setLatLng([lat, lng]);
            await reverseGeocodePin(lat, lng);
        },
        () => {
            if (els.pickerStatus) {
                els.pickerStatus.textContent = "Location permission blocked. Use manual input or drag the map pin.";
            }
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
}

function saveSelectedLocation() {
    const typed = (els.manualLocationInput?.value || "").trim();
    state.location = {
        label: typed || draftLocation.label || DEFAULT_LOCATION.label,
        lat: draftLocation.lat || DEFAULT_LOCATION.lat,
        lng: draftLocation.lng || DEFAULT_LOCATION.lng
    };
    state.showAllAreasFallback = false;

    writeJSON(STORAGE_KEYS.LOCATION, state.location);
    syncWithBackend("/location", state.location);
    toggleLocationPicker(false);
    renderAll();
}

// ==================== FILTERING & RENDERING ====================
function getAreaFilteredIssues() {
    const tokens = extractAreaTokens(state.location.label);
    if (tokens.length === 0) return state.issues;

    const matched = state.issues.filter((issue) => {
        const hay = String(issue.location || "").toLowerCase();
        return tokens.some((token) => hay.includes(token));
    });

    return matched;
}

function getFeedIssues() {
    const areaIssues = getAreaFilteredIssues();
    const basePool = areaIssues.length > 0 || state.showAllAreasFallback ? (areaIssues.length > 0 ? areaIssues : state.issues) : [];

    if (state.categoryFilter === "all") return basePool;
    return basePool.filter((issue) => issue.category === state.categoryFilter);
}

function renderLocationBar() {
    if (els.currentLocationText) {
        els.currentLocationText.textContent = state.location.label;
    }
    if (els.feedSubtitle) {
        els.feedSubtitle.textContent = `Showing issues near ${state.location.label}. Your submitted complaints also sync here.`;
    }
}

function renderFeed() {
    if (!els.complaintsFeed) return;

    const areaIssues = getAreaFilteredIssues();
    const visibleIssues = getFeedIssues();

    if (visibleIssues.length === 0) {
        const noAreaMatch = areaIssues.length === 0 && !state.showAllAreasFallback;
        els.complaintsFeed.innerHTML = `
            <div class="empty-feed-card">
                <p><strong>${noAreaMatch ? "No issues found for this location yet." : "No issues found in this category."}</strong></p>
                <p style="margin-top: 6px;">${noAreaMatch ? "You can submit a new report or view nearby issues." : "Try selecting another category."}</p>
                ${
                    noAreaMatch
                        ? `<button type="button" class="picker-btn picker-btn-secondary" id="showAllAreasBtn" style="margin-top: 12px;">Show All Nearby Issues</button>`
                        : ""
                }
            </div>
        `;
        document.getElementById("showAllAreasBtn")?.addEventListener("click", () => {
            state.showAllAreasFallback = true;
            renderFeed();
        });
        return;
    }

    els.complaintsFeed.innerHTML = visibleIssues
        .map((issue) => {
            const isOwn = issue.authorId === CURRENT_USER.id;
            const statusClass =
                issue.status === "Pending"
                    ? "status-pending"
                    : issue.status === "In Progress"
                        ? "status-progress"
                        : "status-resolved";

            return `
                <article class="issue-card" data-category="${issue.category}" data-issue-id="${issue.id}">
                    <div class="issue-card-top">
                        <span class="category-pill">${issue.categoryLabel}</span>
                        <span class="status-pill ${statusClass}">${formatStatusLabel(issue.status)}</span>
                    </div>

                    <h3 class="issue-title">${issue.title}</h3>
                    <p class="issue-desc">${issue.desc}</p>

                    <div class="issue-meta">
                        <span><strong>Location:</strong> ${issue.location}</span>
                        <span><strong>ID:</strong> #${issue.id}</span>
                        <span><strong>By:</strong> ${issue.authorName}</span>
                    </div>

                    <div class="issue-card-footer">
                        <span class="issue-date">Reported on ${issue.date}</span>
                        <button
                            type="button"
                            class="upvote-btn ${issue.upvotedByMe ? "upvoted" : ""} ${isOwn ? "own-report" : ""}"
                            data-upvote-id="${issue.id}"
                            ${isOwn ? "disabled title='You cannot upvote your own complaint'" : ""}
                        >
                            ${isOwn ? "Your Report" : issue.upvotedByMe ? "▲ Upvoted" : "▲ Upvote"}
                            <span class="upvote-count">${issue.upvotes}</span>
                        </button>
                    </div>
                </article>
            `;
        })
        .join("");
}

function renderSidebarStats() {
    const areaIssues = getAreaFilteredIssues();
    const pool = areaIssues.length > 0 || state.showAllAreasFallback ? (areaIssues.length > 0 ? areaIssues : state.issues) : [];

    if (els.localTotalCount) els.localTotalCount.textContent = String(pool.length);
    if (els.localResolvedCount) {
        els.localResolvedCount.textContent = String(pool.filter((i) => i.status === "Resolved").length);
    }

    if (!els.breakdownList) return;

    const total = pool.length || 1;
    const rows = Object.entries(CATEGORY_LABELS).map(([key, label]) => {
        const count = pool.filter((i) => i.category === key).length;
        const pct = Math.round((count / total) * 100);
        return { key, label, count, pct };
    });

    els.breakdownList.innerHTML = rows
        .map(
            (row) => `
                <li class="breakdown-item">
                    <div class="breakdown-info">
                        <span>${row.label}</span>
                        <strong>${row.count}</strong>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${row.pct}%;"></div>
                    </div>
                </li>
            `
        )
        .join("");
}

function renderLeaderboard() {
    if (!els.leaderboardBody) return;

    const baseUsers = getLeaderboardBase();
    const myIssues = state.issues.filter((i) => i.authorId === CURRENT_USER.id);
    const myUpvotesGiven = state.issues.filter((i) => i.upvotedByMe).length;

    const computed = baseUsers.map((user) => {
        if (user.id === CURRENT_USER.id) {
            const complaints = myIssues.length;
            const upvotesGiven = myUpvotesGiven;
            const upvotesReceived = myIssues.reduce((sum, i) => sum + (i.upvotes || 0), 0);
            const points =
                (user.basePoints || 0) +
                upvotesGiven * POINTS.UPVOTE_GIVEN +
                upvotesReceived * POINTS.UPVOTE_RECEIVED;

            return {
                ...user,
                area: state.location.label.split(",")[0] || user.area,
                complaints,
                upvotesGiven,
                upvotesReceived,
                points
            };
        }

        return {
            ...user,
            complaints: user.baseComplaints || 0,
            upvotesGiven: user.baseUpvotesGiven || 0,
            upvotesReceived: user.baseUpvotesReceived || 0,
            points: user.basePoints || 0
        };
    });

    const scope = state.leaderboardScope;
    const filtered =
        scope === "all-time"
            ? computed
            : computed.filter((u) => u.id === CURRENT_USER.id || u.scope === scope || scope === "area");

    filtered.sort((a, b) => b.points - a.points);

    els.leaderboardBody.innerHTML = filtered
        .map((row, idx) => {
            const rank = idx + 1;
            const isTop = rank === 1;
            const isMe = row.id === CURRENT_USER.id;

            return `
                <tr class="${isTop ? "rank-top" : ""} ${isMe ? "is-current-user" : ""}">
                    <td><span class="rank-badge">#${rank}</span></td>
                    <td>
                        <strong>${row.name}</strong>
                        <span class="sub-meta">${row.area}</span>
                    </td>
                    <td>${row.complaints}</td>
                    <td>${row.upvotesGiven}</td>
                    <td>${row.upvotesReceived}</td>
                    <td><strong class="points-pill">${row.points.toLocaleString()}</strong></td>
                </tr>
            `;
        })
        .join("");
}

function renderAll() {
    renderLocationBar();
    renderFeed();
    renderSidebarStats();
    renderLeaderboard();
}

// ==================== UPVOTE & VIEW SWITCHING ====================
function handleUpvoteClick(issueId) {
    const issue = state.issues.find((i) => i.id === issueId);
    if (!issue || issue.authorId === CURRENT_USER.id) return;

    const addingUpvote = !issue.upvotedByMe;
    issue.upvotedByMe = addingUpvote;
    issue.upvotes = Math.max(0, (issue.upvotes || 0) + (addingUpvote ? 1 : -1));

    const sign = addingUpvote ? 1 : -1;
    awardPointsToUser(CURRENT_USER.id, sign * POINTS.UPVOTE_GIVEN);
    if (issue.authorId) {
        awardPointsToUser(issue.authorId, sign * POINTS.UPVOTE_RECEIVED);
    }

    writeJSON(STORAGE_KEYS.ISSUES, state.issues);
    syncWithBackend("/upvote", { issueId, upvoted: addingUpvote });
    renderAll();
}

function switchView(viewName) {
    state.activeView = viewName;

    els.navLinks.forEach((link) => {
        const isTarget = link.dataset.view === viewName;
        link.classList.toggle("active", isTarget);
        if (isTarget) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    els.viewPanels.forEach((panel) => {
        const isTarget = panel.dataset.viewPanel === viewName;
        panel.classList.toggle("active", isTarget);
        panel.hidden = !isTarget;
    });
}

// ==================== EVENT LISTENERS ====================
els.navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
        const view = link.dataset.view;
        if (!view) return;
        e.preventDefault();
        switchView(view);
    });
});

els.detectLocationBtn?.addEventListener("click", () => toggleLocationPicker());
els.closeLocationPickerBtn?.addEventListener("click", () => toggleLocationPicker(false));
els.searchLocationBtn?.addEventListener("click", searchManualLocation);
els.useCurrentGpsBtn?.addEventListener("click", detectCurrentGps);
els.saveLocationBtn?.addEventListener("click", saveSelectedLocation);

els.categoryFilter?.addEventListener("change", (e) => {
    state.categoryFilter = e.target.value;
    renderFeed();
});

els.leaderboardScope?.addEventListener("change", (e) => {
    state.leaderboardScope = e.target.value;
    renderLeaderboard();
});

els.complaintsFeed?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-upvote-id]");
    if (!btn || btn.disabled) return;
    handleUpvoteClick(btn.dataset.upvoteId);
});

window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEYS.RAW_REPORTS || e.key === STORAGE_KEYS.ISSUES) {
        state.issues = syncReportsFromFormAndStore();
        renderAll();
    }
    if (e.key === STORAGE_KEYS.LOCATION) {
        state.location = readJSON(STORAGE_KEYS.LOCATION, DEFAULT_LOCATION);
        renderAll();
    }
});

// ==================== INIT ====================
renderAll();