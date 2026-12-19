// Submission and word count limits
const DAILY_LIMIT = 5;
const MIN_WORDS = 5;
const MAX_WORDS = 250;
const MIN_UNIQUE_WORDS = 4;

// Shared storage keys (synced with citizen.js & dashboard/script.js)
const STORAGE_KEYS = {
    RAW_REPORTS: "civicVoiceReports",
    ISSUES: "civicvoice_my_issues",
    AWARDED_REPORTS: "civicvoice_awarded_reports"
};

const CURRENT_USER = {
    id: "you",
    name: "You"
};

const SUBMIT_POINTS = 50;

// Main page elements
const slidesTrack = document.getElementById("slidesTrack");
const reportForm = document.getElementById("reportForm");
const resultCard = document.getElementById("resultCard");
const pageLayout = document.querySelector(".page-layout");
const dailyLimitBanner = document.getElementById("dailyLimitBanner");
const remainingCountEl = document.getElementById("remainingCount");
const submitBtn = document.getElementById("submitGrievanceBtn");

// Stepper elements
const step1 = document.getElementById("stepIndicator1");
const step2 = document.getElementById("stepIndicator2");
const step3 = document.getElementById("stepIndicator3");
const line1 = document.getElementById("line1");
const line2 = document.getElementById("line2");

// Form input elements
const locationInput = document.getElementById("location");
const authorityLatInput = document.getElementById("authorityLat");
const authorityLngInput = document.getElementById("authorityLng");
const landmarkInput = document.getElementById("landmark");
const areaTypeSelect = document.getElementById("areaType");
const wardInput = document.getElementById("ward");
const categorySelect = document.getElementById("category");
const languageSelect = document.getElementById("language");
const departmentInput = document.getElementById("department");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const wordCountHint = document.getElementById("wordCountHint");
const mediaInput = document.getElementById("media");

// Media preview elements
const mediaFileInfo = document.getElementById("mediaFileInfo");
const removeMediaBtn = document.getElementById("removeMediaBtn");
const previewBox = document.getElementById("mediaPreview");
const imgPreview = document.getElementById("imagePreview");
const vidPreview = document.getElementById("videoPreview");

// Initialize interactive Leaflet map (defaults near Durgapur, West Bengal)
const defaultLat = 23.5204;
const defaultLng = 87.3119;

const map = L.map("interactiveMap").setView([defaultLat, defaultLng], 13);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

// Draggable pin marker
const pinMarker = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(map);

// Helper: saves exact GPS silently for authorities & updates readable address box
async function updateLocationFromPin(lat, lng) {
    const statusText = document.getElementById("locationStatus");
    const fixedLat = Number(lat).toFixed(6);
    const fixedLng = Number(lng).toFixed(6);

    // 1. Reserve exact coordinates silently for authorities
    authorityLatInput.value = fixedLat;
    authorityLngInput.value = fixedLng;

    statusText.textContent = "Pin placed! Finding readable street/area name...";

    // 2. Convert coordinates into readable street/area name for the citizen
    try {
        const response = await fetch(
            "https://nominatim.openstreetmap.org/reverse?format=json&lat=" + fixedLat + "&lon=" + fixedLng
        );
        const data = await response.json();

        if (data && data.display_name) {
            locationInput.value = data.display_name;
            statusText.textContent = "Pin adjusted! Drag the pin or tap the map to fine-tune the exact spot.";
        } else {
            statusText.textContent = "Exact spot pinned for authorities. You can add a street/area name above if needed.";
        }
    } catch (error) {
        statusText.textContent = "Exact spot pinned for authorities. You can edit the address text if needed.";
    }

    updateDepartment();
}

// 1. User drags the pin with finger or mouse
pinMarker.on("dragend", function () {
    const pos = pinMarker.getLatLng();
    updateLocationFromPin(pos.lat, pos.lng);
});

// 2. User taps/clicks anywhere on the map to move the pin there
map.on("click", function (event) {
    const lat = event.latlng.lat;
    const lng = event.latlng.lng;
    pinMarker.setLatLng([lat, lng]);
    updateLocationFromPin(lat, lng);
});

// 3. User types a street/area name and clicks "Find on Map"
document.getElementById("searchAddressBtn").addEventListener("click", async function () {
    const query = locationInput.value.trim();
    const statusText = document.getElementById("locationStatus");

    if (query === "") {
        statusText.textContent = "Please type a street name, landmark, or area first.";
        return;
    }

    statusText.textContent = "Searching map for \"" + query + "\"...";

    try {
        const response = await fetch(
            "https://nominatim.openstreetmap.org/search?format=json&q=" + encodeURIComponent(query) + "&limit=1"
        );
        const results = await response.json();

        if (results && results.length > 0) {
            const lat = Number(results[0].lat);
            const lng = Number(results[0].lon);

            map.setView([lat, lng], 16);
            pinMarker.setLatLng([lat, lng]);
            authorityLatInput.value = lat.toFixed(6);
            authorityLngInput.value = lng.toFixed(6);
            locationInput.value = results[0].display_name;
            statusText.textContent = "Street found! Drag the pin with your finger or tap the map to adjust to the exact spot.";
            updateDepartment();
        } else {
            statusText.textContent = "Could not find that exact street. Try adding your city name (e.g., \"City Centre, Durgapur\").";
        }
    } catch (error) {
        statusText.textContent = "Unable to search address right now. Please check your internet or drag the pin on the map.";
    }
});

// 4. User clicks "Detect Live Location"
document.getElementById("getLocationBtn").addEventListener("click", function () {
    const statusText = document.getElementById("locationStatus");
    const gpsBtn = document.getElementById("getLocationBtn");

    if (!navigator.geolocation) {
        statusText.textContent = "GPS is not supported by your browser. Type your street name and click \"Find on Map\".";
        return;
    }

    statusText.textContent = "Detecting live location...";
    gpsBtn.disabled = true;

    navigator.geolocation.getCurrentPosition(
        function (position) {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            map.setView([lat, lng], 17);
            pinMarker.setLatLng([lat, lng]);
            updateLocationFromPin(lat, lng);
            gpsBtn.disabled = false;
        },
        function (error) {
            if (error.code === error.PERMISSION_DENIED) {
                statusText.textContent = "Location permission blocked. Type your street name above and click \"Find on Map\", then drag the pin.";
            } else {
                statusText.textContent = "Could not detect GPS. Type your street name above and click \"Find on Map\", then drag the pin.";
            }
            gpsBtn.disabled = false;
        },
        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
});

// Safe JSON helpers
function readJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
        return fallback;
    }
}

function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

// Returns today's date as YYYY-M-D (matches dashboard/script.js daily quota check)
function getTodayKey() {
    const today = new Date();
    return today.getFullYear() + "-" + (today.getMonth() + 1) + "-" + today.getDate();
}

// Loads saved reports from localStorage
function getSavedReports() {
    const parsed = readJSON(STORAGE_KEYS.RAW_REPORTS, []);
    return Array.isArray(parsed) ? parsed : [];
}

// Generates a unique report ID that does not collide with existing reports
function generateUniqueReportId(existingReports, existingIssues) {
    const usedIds = new Set();
    existingReports.forEach((r) => {
        if (r && r.id) usedIds.add(String(r.id));
    });
    existingIssues.forEach((i) => {
        if (i && i.id) usedIds.add(String(i.id));
    });

    let appId = "";
    let attempts = 0;
    do {
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        appId = "CV-2026-" + randomNum;
        attempts += 1;
    } while (usedIds.has(appId) && attempts < 25);

    return appId;
}

// Syncs newly submitted report into civicvoice_my_issues + marks submission points once
function syncReportToSharedStore(report) {
    const issues = readJSON(STORAGE_KEYS.ISSUES, []);
    const safeIssues = Array.isArray(issues) ? issues : [];
    const alreadyInIssues = safeIssues.some((item) => item && item.id === report.id);

    const latNum = report.authorityCoords && report.authorityCoords.lat !== null
        ? Number(report.authorityCoords.lat)
        : NaN;
    const lngNum = report.authorityCoords && report.authorityCoords.lng !== null
        ? Number(report.authorityCoords.lng)
        : NaN;
    const coords = Number.isFinite(latNum) && Number.isFinite(lngNum) ? [latNum, lngNum] : null;

    if (!alreadyInIssues) {
        const syncedIssue = {
            id: report.id,
            title: report.title,
            category: report.categoryKey || "general",
            categoryLabel: report.category,
            desc: report.description,
            location: report.ward ? report.location + " (" + report.ward + ")" : report.location,
            coords: coords,
            authorityCoords: report.authorityCoords,
            department: report.department,
            status: "Pending",
            upvotes: 0,
            votes: 0,
            upvoted: false,
            upvotedByMe: false,
            authorId: CURRENT_USER.id,
            authorName: CURRENT_USER.name,
            date: report.date,
            timestamp: report.timestamp,
            scope: "area"
        };

        safeIssues.unshift(syncedIssue);
        writeJSON(STORAGE_KEYS.ISSUES, safeIssues);
    }

    const awarded = readJSON(STORAGE_KEYS.AWARDED_REPORTS, []);
    const awardedSet = new Set(Array.isArray(awarded) ? awarded : []);
    if (!awardedSet.has(report.id)) {
        awardedSet.add(report.id);
        writeJSON(STORAGE_KEYS.AWARDED_REPORTS, Array.from(awardedSet));

        const lbBase = readJSON("civicvoice_leaderboard_base", null);
        if (Array.isArray(lbBase)) {
            const me = lbBase.find((u) => u && u.id === CURRENT_USER.id);
            if (me) {
                me.basePoints = Math.max(0, Number(me.basePoints || 0) + SUBMIT_POINTS);
                writeJSON("civicvoice_leaderboard_base", lbBase);
            }
        }
    }
}

// Counts reports submitted today
function getTodaySubmissionCount() {
    const reports = getSavedReports();
    const todayKey = getTodayKey();
    let count = 0;
    for (let i = 0; i < reports.length; i++) {
        if (reports[i] && reports[i].dateKey === todayKey) {
            count = count + 1;
        }
    }
    return count;
}

// Updates the daily quota banner and submit button state
function updateDailyLimitUI() {
    const usedToday = getTodaySubmissionCount();
    const remaining = DAILY_LIMIT - usedToday;

    if (remaining <= 0) {
        dailyLimitBanner.textContent = "Daily limit reached (5 / 5 reports submitted today). Please come back tomorrow.";
        dailyLimitBanner.className = "daily-limit-banner limit-reached";
        submitBtn.disabled = true;
    } else {
        remainingCountEl.textContent = remaining;
        dailyLimitBanner.className = "daily-limit-banner";
        submitBtn.disabled = false;
    }
}

updateDailyLimitUI();

// Slides to the requested step and updates the stepper
function goToSlide(slideNumber) {
    if (slideNumber === 1) {
        slidesTrack.style.transform = "translateX(0%)";
        step1.className = "stepper-item active-step";
        step2.className = "stepper-item";
        step3.className = "stepper-item";
        line1.className = "stepper-line";
        line2.className = "stepper-line";
    } else if (slideNumber === 2) {
        slidesTrack.style.transform = "translateX(-33.3333%)";
        step1.className = "stepper-item completed-step";
        step2.className = "stepper-item active-step";
        step3.className = "stepper-item";
        line1.className = "stepper-line completed-line";
        line2.className = "stepper-line";
    } else if (slideNumber === 3) {
        slidesTrack.style.transform = "translateX(-66.6666%)";
        step1.className = "stepper-item completed-step";
        step2.className = "stepper-item completed-step";
        step3.className = "stepper-item active-step";
        line1.className = "stepper-line completed-line";
        line2.className = "stepper-line completed-line";
    }
}

// Slide 1 to Slide 2 validation
document.getElementById("nextToStep2").addEventListener("click", function () {
    if (
        locationInput.value.trim() === "" ||
        landmarkInput.value.trim() === "" ||
        areaTypeSelect.value === "" ||
        wardInput.value.trim() === ""
    ) {
        alert("Please fill in your Location, Nearest Landmark, Area / Local Body Type, and Ward / Pincode before proceeding.");
        return;
    }
    goToSlide(2);
});

// Slide 2 back to Slide 1
document.getElementById("backToStep1").addEventListener("click", function () {
    goToSlide(1);
});

// Slide 3 back to Slide 2
document.getElementById("backToStep2").addEventListener("click", function () {
    goToSlide(2);
});

// Splits description into non-empty lowercase words
function getCleanWords(text) {
    const rawParts = text.trim().split(" ");
    const words = [];
    for (let i = 0; i < rawParts.length; i++) {
        const cleaned = rawParts[i].trim().toLowerCase();
        if (cleaned !== "") {
            words.push(cleaned);
        }
    }
    return words;
}

// Counts unique words to prevent repeated spam text
function countUniqueWords(words) {
    const unique = [];
    for (let i = 0; i < words.length; i++) {
        if (!unique.includes(words[i])) {
            unique.push(words[i]);
        }
    }
    return unique.length;
}

// Updates live word counter while typing
descriptionInput.addEventListener("input", function () {
    const words = getCleanWords(descriptionInput.value);
    const count = words.length;

    if (count < MIN_WORDS) {
        wordCountHint.textContent = "Words: " + count + " / " + MIN_WORDS + " minimum (add " + (MIN_WORDS - count) + " more)";
        wordCountHint.className = "hint word-count-invalid";
    } else if (count > MAX_WORDS) {
        wordCountHint.textContent = "Words: " + count + " / " + MAX_WORDS + " maximum (too long)";
        wordCountHint.className = "hint word-count-invalid";
    } else {
        wordCountHint.textContent = "Words: " + count + " / " + MAX_WORDS + " (Good description)";
        wordCountHint.className = "hint word-count-valid";
    }
});

// Slide 2 to Slide 3 validation
document.getElementById("nextToStep3").addEventListener("click", function () {
    const selectedSeverity = document.querySelector('input[name="severity"]:checked');
    if (
        categorySelect.value === "" ||
        !selectedSeverity ||
        titleInput.value.trim() === "" ||
        descriptionInput.value.trim() === ""
    ) {
        alert("Please complete Category, Severity Level, Subject, and Description before proceeding.");
        return;
    }

    const words = getCleanWords(descriptionInput.value);
    const uniqueCount = countUniqueWords(words);

    if (words.length < MIN_WORDS) {
        alert("Please write at least " + MIN_WORDS + " words in your description.");
        return;
    }
    if (words.length > MAX_WORDS) {
        alert("Please keep your description under " + MAX_WORDS + " words.");
        return;
    }
    if (uniqueCount < MIN_UNIQUE_WORDS) {
        alert("Please avoid repeating the same word; provide a brief, meaningful description.");
        return;
    }

    goToSlide(3);
});

// Maps sample pincodes or area types to a governing authority
function getGoverningAuthority(areaType, wardText, locationText) {
    const combined = (wardText + " " + locationText).toLowerCase();

    if (combined.includes("713209") || combined.includes("713216") || combined.includes("durgapur")) {
        return "Durgapur Municipal Corporation (DMC)";
    } else if (combined.includes("700001") || combined.includes("kolkata")) {
        return "Kolkata Municipal Corporation (KMC)";
    } else if (combined.includes("713301") || combined.includes("asansol")) {
        return "Asansol Municipal Corporation (AMC)";
    }

    if (areaType === "corporation") {
        return "District Municipal Corporation";
    } else if (areaType === "municipality") {
        return "Local Municipality / Nagar Palika";
    } else if (areaType === "panchayat") {
        return "Local Gram Panchayat";
    } else if (areaType === "highway") {
        return "NHAI / State Public Works Department (PWD)";
    }
    return "Local Civic Authority";
}

// Returns the initial execution tier based on area type
function getExecutionLevel(areaType) {
    if (areaType === "corporation") {
        return "Level 1: Ward Engineer -> Executive Engineer (Borough Office)";
    } else if (areaType === "municipality") {
        return "Level 1: Ward Inspector -> Assistant Engineer (Town Hall)";
    } else if (areaType === "panchayat") {
        return "Level 1: Panchayat Secretary -> Block Development Officer (BDO)";
    } else if (areaType === "highway") {
        return "Level 1: Regional Maintenance Unit -> Project Director";
    }
    return "Level 1: Local Field Officer Review";
}

// Updates the assigned authority and department field
function updateDepartment() {
    const area = areaTypeSelect.value;
    const cat = categorySelect.value;

    if (area === "" || cat === "") {
        departmentInput.value = "Select Area Type & Category to auto-assign";
        return;
    }

    const authorityName = getGoverningAuthority(area, wardInput.value, locationInput.value);

    let deptName = "";
    if (cat === "roads") {
        deptName = "Roads & Bridges Engineering Dept.";
    } else if (cat === "water") {
        deptName = "Water Works & Supply Dept.";
    } else if (cat === "electricity") {
        deptName = "Electrical & Street Lighting Dept.";
    } else if (cat === "sanitation") {
        deptName = "Solid Waste & Sanitation Dept.";
    } else if (cat === "drainage") {
        deptName = "Drainage & Sewerage Dept.";
    } else {
        deptName = "General Civic Administration";
    }

    departmentInput.value = authorityName + " - " + deptName;
}

areaTypeSelect.addEventListener("change", updateDepartment);
categorySelect.addEventListener("change", updateDepartment);
wardInput.addEventListener("input", updateDepartment);

// Displays photo or video preview with file info
mediaInput.addEventListener("change", function (event) {
    const file = event.target.files[0];

    if (!file) {
        previewBox.style.display = "none";
        return;
    }

    const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
    mediaFileInfo.textContent = file.name + " (" + sizeInMB + " MB)";

    const fileURL = URL.createObjectURL(file);
    previewBox.style.display = "block";

    if (file.type.startsWith("image/")) {
        imgPreview.src = fileURL;
        imgPreview.style.display = "block";
        vidPreview.style.display = "none";
    } else if (file.type.startsWith("video/")) {
        vidPreview.src = fileURL;
        vidPreview.style.display = "block";
        imgPreview.style.display = "none";
    }
});

// Clears selected media file so user can upload another
removeMediaBtn.addEventListener("click", function () {
    mediaInput.value = "";
    imgPreview.src = "";
    vidPreview.src = "";
    imgPreview.style.display = "none";
    vidPreview.style.display = "none";
    previewBox.style.display = "none";
    mediaFileInfo.textContent = "";
});

// Handles form submission, saves report, syncs stores, and shows receipt
reportForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (getTodaySubmissionCount() >= DAILY_LIMIT) {
        alert("You have reached the maximum limit of 5 grievances per day. Please try again tomorrow.");
        return;
    }

    if (mediaInput.files.length === 0) {
        alert("Please upload at least one photo or video as proof before submitting.");
        return;
    }

    const existingReports = getSavedReports();
    const existingIssues = readJSON(STORAGE_KEYS.ISSUES, []);
    const appId = generateUniqueReportId(
        existingReports,
        Array.isArray(existingIssues) ? existingIssues : []
    );

    const selectedSeverity = document.querySelector('input[name="severity"]:checked').value;
    const areaText = areaTypeSelect.options[areaTypeSelect.selectedIndex].text;
    const catKey = categorySelect.value;
    const catText = categorySelect.options[categorySelect.selectedIndex].text;
    const selectedLanguage = languageSelect.value;
    const authorityName = getGoverningAuthority(areaTypeSelect.value, wardInput.value, locationInput.value);
    const executionLevel = getExecutionLevel(areaTypeSelect.value);
    const now = Date.now();
    const formattedDate = new Date(now).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

    const latVal = authorityLatInput.value !== "" ? Number(authorityLatInput.value) : null;
    const lngVal = authorityLngInput.value !== "" ? Number(authorityLngInput.value) : null;

    const newReport = {
        id: appId,
        location: locationInput.value.trim(),
        authorityCoords: {
            lat: Number.isFinite(latVal) ? latVal : null,
            lng: Number.isFinite(lngVal) ? lngVal : null
        },
        landmark: landmarkInput.value.trim(),
        areaType: areaText,
        ward: wardInput.value.trim(),
        authority: authorityName,
        categoryKey: catKey,
        category: catText,
        language: selectedLanguage,
        department: departmentInput.value,
        executionLevel: executionLevel,
        severity: selectedSeverity,
        title: titleInput.value.trim(),
        description: descriptionInput.value.trim(),
        mediaFileName: mediaInput.files[0].name,
        status: "Pending Review",
        votes: 0,
        upvotes: 0,
        upvoted: false,
        upvotedByMe: false,
        authorId: CURRENT_USER.id,
        authorName: CURRENT_USER.name,
        date: formattedDate,
        timestamp: now,
        dateKey: getTodayKey()
    };

    existingReports.push(newReport);
    writeJSON(STORAGE_KEYS.RAW_REPORTS, existingReports);
    syncReportToSharedStore(newReport);

    // Populate confirmation receipt
    document.getElementById("appIdDisplay").textContent = appId;
    document.getElementById("landmarkDisplay").textContent = landmarkInput.value.trim();
    document.getElementById("areaDisplay").textContent = areaText + " (" + wardInput.value.trim() + ")";
    document.getElementById("authorityDisplay").textContent = authorityName;
    document.getElementById("deptDisplay").textContent = departmentInput.value;
    document.getElementById("executionLevelDisplay").textContent = executionLevel;
    document.getElementById("languageDisplay").textContent = selectedLanguage;
    document.getElementById("categoryDisplay").textContent = catText;
    document.getElementById("severityDisplay").textContent = selectedSeverity;

    updateDailyLimitUI();
    pageLayout.style.display = "none";
    resultCard.style.display = "block";
});

// Resets form to submit another grievance
document.getElementById("newReportBtn").addEventListener("click", function () {
    reportForm.reset();
    authorityLatInput.value = "";
    authorityLngInput.value = "";
    map.setView([defaultLat, defaultLng], 13);
    pinMarker.setLatLng([defaultLat, defaultLng]);
    imgPreview.src = "";
    vidPreview.src = "";
    imgPreview.style.display = "none";
    vidPreview.style.display = "none";
    previewBox.style.display = "none";
    mediaFileInfo.textContent = "";
    document.getElementById("locationStatus").textContent = "Type a street name and click \"Find on Map\", or click \"Detect Live Location\". Then drag the pin to the exact spot.";
    departmentInput.value = "Select Area Type & Category to auto-assign";
    wordCountHint.textContent = "Words: 0 / 5 minimum (max 250)";
    wordCountHint.className = "hint";
    goToSlide(1);
    updateDailyLimitUI();
    resultCard.style.display = "none";
    pageLayout.style.display = "flex";
});