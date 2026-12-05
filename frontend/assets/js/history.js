const API_BASE_URL = "http://127.0.0.1:8000/api";
const BUSINESS_ID = 1;

const elements = {
    totalRuns: document.getElementById("totalRuns"),
    completedRuns: document.getElementById("completedRuns"),
    failedRuns: document.getElementById("failedRuns"),
    historyMessage: document.getElementById("historyMessage"),
    historyTableWrapper: document.getElementById("historyTableWrapper"),
    historyTableBody: document.getElementById("historyTableBody"),
    historyEmpty: document.getElementById("historyEmpty"),
    recordsCount: document.getElementById("recordsCount"),
    historySearch: document.getElementById("historySearch"),
    statusFilter: document.getElementById("statusFilter"),
    refreshButton: document.getElementById("refreshButton"),
    sidebar: document.getElementById("sidebar"),
    menuToggle: document.getElementById("menuToggle"),
    sidebarClose: document.getElementById("sidebarClose")

    
};

let analysisRuns = [];


// =========================================
// API REQUEST
// =========================================

async function apiRequest(endpoint) {
    const response = await fetch(API_BASE_URL + endpoint);

    let data;

    try {
        data = await response.json();
    } catch (error) {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok) {
        throw new Error(
            data.detail || "Unable to load analysis history."
        );
    }

    return data;
}


// =========================================
// HELPERS
// =========================================

function escapeHTML(value) {
    const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    };

    return String(value === null || value === undefined ? "" : value)
        .replace(/[&<>"']/g, function (character) {
            return entities[character];
        });
}


function normalizeStatus(status) {
    return String(status || "unknown").trim().toLowerCase();
}


function formatStatus(status) {
    const normalized = normalizeStatus(status);

    if (normalized === "completed") {
        return "Completed";
    }

    if (normalized === "failed") {
        return "Failed";
    }

    if (
        normalized === "pending" ||
        normalized === "processing" ||
        normalized === "running"
    ) {
        return "Pending";
    }

    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}


function getStatusClass(status) {
    const normalized = normalizeStatus(status);

    if (normalized === "completed") {
        return "status-completed";
    }

    if (normalized === "failed") {
        return "status-failed";
    }

    if (
        normalized === "pending" ||
        normalized === "processing" ||
        normalized === "running"
    ) {
        return "status-pending";
    }

    return "status-unknown";
}


function formatDate(dateValue) {
    if (!dateValue) {
        return "Not available";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


// =========================================
// MESSAGE HANDLING
// =========================================

function showMessage(message) {
    elements.historyMessage.textContent = message;
    elements.historyMessage.hidden = false;
    elements.historyTableWrapper.hidden = true;
    elements.historyEmpty.hidden = true;
}


function showHistoryTable() {
    elements.historyMessage.hidden = true;
    elements.historyTableWrapper.hidden = false;
    elements.historyEmpty.hidden = true;
}


// =========================================
// LOAD ANALYSIS HISTORY
// =========================================

async function loadAnalysisHistory() {
    showMessage("Loading analysis history...");

    elements.refreshButton.disabled = true;
    try {
        const data = await apiRequest(
            "/analysis/business/" + BUSINESS_ID + "/runs"
        );

        analysisRuns = Array.isArray(data.runs) ? data.runs : [];

        updateStatistics();
        renderHistory();

    } catch (error) {
        console.error("History loading error:", error);

        showMessage(
            error.message || "Something went wrong while loading history."
        );

    } finally {
        elements.refreshButton.disabled = false;
    }

    businessNameElement.textContent =
            data.business_name || "My Business";
}


// =========================================
// UPDATE STATISTICS
// =========================================

function updateStatistics() {
    const total = analysisRuns.length;

    const completed = analysisRuns.filter(function (run) {
        return normalizeStatus(run.status) === "completed";
    }).length;

    const failed = analysisRuns.filter(function (run) {
        return normalizeStatus(run.status) === "failed";
    }).length;

    elements.totalRuns.textContent = total;
    elements.completedRuns.textContent = completed;
    elements.failedRuns.textContent = failed;
}


// =========================================
// FILTER HISTORY
// =========================================

function getFilteredRuns() {
    const searchTerm = elements.historySearch.value.trim().toLowerCase();
    const selectedStatus = elements.statusFilter.value;

    return analysisRuns.filter(function (run) {
        const runId = String(run.id || "").toLowerCase();
        const status = normalizeStatus(run.status);

        const matchesSearch =
            runId.includes(searchTerm) ||
            status.includes(searchTerm);

        let matchesStatus = true;

        if (selectedStatus === "pending") {
            matchesStatus = [
                "pending",
                "processing",
                "running"
            ].includes(status);

        } else if (selectedStatus !== "all") {
            matchesStatus = status === selectedStatus;
        }

        return matchesSearch && matchesStatus;
    });
}


// =========================================
// RENDER HISTORY
// =========================================

function renderHistory() {
    const filteredRuns = getFilteredRuns();

    elements.recordsCount.textContent =
        filteredRuns.length + " records";

    elements.historyTableBody.innerHTML = "";

    if (filteredRuns.length === 0) {
        elements.historyMessage.hidden = true;
        elements.historyTableWrapper.hidden = true;
        elements.historyEmpty.hidden = false;
        return;
    }

    showHistoryTable();

    filteredRuns.forEach(function (run) {
        const status = normalizeStatus(run.status);
        const statusLabel = formatStatus(status);
        const statusClass = getStatusClass(status);

        const totalFeedback = Number(run.total_feedback) || 0;
        const processedFeedback = Number(run.processed_feedback) || 0;

        const date = formatDate(run.completed_at || run.created_at);

        const row = document.createElement("tr");

        row.innerHTML =
            '<td><span class="run-id">#' +
            escapeHTML(run.id) +
            '</span></td>' +

            '<td><span class="status-badge ' +
            statusClass +
            '">' +
            escapeHTML(statusLabel) +
            '</span></td>' +

            '<td>' + totalFeedback + '</td>' +
            '<td>' + processedFeedback + '</td>' +

            '<td>' + escapeHTML(date) + '</td>' +

            '<td><button class="details-button" type="button" data-run-id="' +
            escapeHTML(run.id) +
            '">View Details</button></td>';

        elements.historyTableBody.appendChild(row);
    });
}


// =========================================
// SHOW RUN DETAILS
// =========================================

function toggleRunDetails(runId, button) {
    const detailsId = "details-" + runId;
    const existingRow = document.getElementById(detailsId);

    if (existingRow) {
        existingRow.remove();
        button.textContent = "View Details";
        return;
    }
    const run = analysisRuns.find(function (item) {
        return String(item.id) === String(runId);
    });

    if (!run) {
        return;
    }

    const status = formatStatus(run.status);
    const createdAt = formatDate(run.created_at);
    const completedAt = formatDate(run.completed_at);

    const detailsRow = document.createElement("tr");

    detailsRow.id = detailsId;
    detailsRow.className = "run-details-row";

    let detailsHTML = "";

    detailsHTML += '<div class="run-details-content">';

    detailsHTML += "<p><strong>Run ID:</strong> #" +
        escapeHTML(run.id) + "</p>";

    detailsHTML += "<p><strong>Status:</strong> " +
        escapeHTML(status) + "</p>";

    detailsHTML += "<p><strong>Created:</strong> " +
        escapeHTML(createdAt) + "</p>";

    detailsHTML += "<p><strong>Completed:</strong> " +
        escapeHTML(completedAt) + "</p>";

    detailsHTML += "<p><strong>Total Feedback:</strong> " +
        (Number(run.total_feedback) || 0) + "</p>";

    detailsHTML += "<p><strong>Processed Feedback:</strong> " +
        (Number(run.processed_feedback) || 0) + "</p>";

    if (normalizeStatus(run.status) === "failed") {
        detailsHTML += "<p><strong>Error Details:</strong> " +
            escapeHTML(run.error_message || "No error information available.") +
            "</p>";
    }

    detailsHTML += "</div>";

    detailsRow.innerHTML =
        '<td colspan="6">' + detailsHTML + "</td>";

    button.closest("tr").after(detailsRow);
    button.textContent = "Hide Details";
}


// =========================================
// EVENT LISTENERS
// =========================================

elements.historySearch.addEventListener("input", function () {
    renderHistory();
});


elements.statusFilter.addEventListener("change", function () {
    renderHistory();
});


elements.refreshButton.addEventListener("click", function () {
    loadAnalysisHistory();
});


elements.historyTableBody.addEventListener("click", function (event) {
    const button = event.target.closest(".details-button");

    if (!button) {
        return;
    }

    const runId = button.dataset.runId;

    toggleRunDetails(runId, button);
});


// =========================================
// SIDEBAR
// =========================================

if (elements.menuToggle && elements.sidebar) {
    elements.menuToggle.addEventListener("click", function () {
        elements.sidebar.classList.toggle("active");
    });
}


if (elements.sidebarClose && elements.sidebar) {
    elements.sidebarClose.addEventListener("click", function () {
        elements.sidebar.classList.remove("active");
    });
}


// =========================================
// INITIALIZE
// =========================================

document.addEventListener("DOMContentLoaded", function () {
    loadAnalysisHistory();
});