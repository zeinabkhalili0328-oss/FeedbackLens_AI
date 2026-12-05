"use strict";

// =========================================
// CONFIGURATION
// =========================================

const API_BASE_URL = "http://127.0.0.1:8000/api";
const BUSINESS_ID = 1;

let analysisRuns = [];
let currentRecommendations = [];


// =========================================
// DOM ELEMENTS
// =========================================

const elements = {
    analysisSelect: document.getElementById("analysisSelect"),
    generateButton: document.getElementById("generateButton"),

    totalRecommendations: document.getElementById("totalRecommendations"),
    highRecommendations: document.getElementById("highRecommendations"),
    mediumRecommendations: document.getElementById("mediumRecommendations"),
    lowRecommendations: document.getElementById("lowRecommendations"),

    recommendationsList: document.getElementById("recommendationsList"),
    recommendationsMessage: document.getElementById("recommendationsMessage"),

    recommendationSearch: document.getElementById("recommendationSearch"),
    priorityFilter: document.getElementById("priorityFilter"),

    mobileMenuButton: document.getElementById("mobileMenuButton"),
    sidebar: document.getElementById("sidebar"),
    sidebarOverlay: document.getElementById("sidebarOverlay")
};


// =========================================
// INITIALIZATION
// =========================================

document.addEventListener("DOMContentLoaded", function () {
    setupEventListeners();
    setupSidebar();
    loadAnalysisRuns();
});


// =========================================
// API REQUEST
// =========================================

async function apiRequest(endpoint, options) {

    const config = options || {};

    config.headers = Object.assign(
        {
            "Content-Type": "application/json"
        },
        config.headers || {}
    );

    let response;

    try {
        response = await fetch(API_BASE_URL + endpoint, config);
    } catch (error) {
        throw new Error(
            "Cannot connect to the backend. Make sure FastAPI is running."
        );
    }

    let data = {};

    try {
        data = await response.json();
    } catch (error) {
        data = {};
    }

    if (!response.ok) {
        const message =
            data.detail ||
            data.message ||
            "Request failed with status " + response.status;

        throw new Error(message);
    }

    return data;
}


// =========================================
// EVENT LISTENERS
// =========================================

function setupEventListeners() {

    elements.analysisSelect.addEventListener("change", function () {
        const runId = this.value;

        clearMessage();

        if (runId) {
            loadRecommendations(runId);
        } else {
            currentRecommendations = [];
            updateStatistics();
            renderRecommendations([]);
            updateGenerateButton();
        }
    });


    elements.generateButton.addEventListener("click", function () {
        generateRecommendations();
    });


    elements.recommendationSearch.addEventListener("input", function () {
        renderRecommendations(getFilteredRecommendations());
    });


    elements.priorityFilter.addEventListener("change", function () {
        renderRecommendations(getFilteredRecommendations());
    });

}


// =========================================
// LOAD ANALYSIS RUNS
// =========================================

async function loadAnalysisRuns() {

    elements.analysisSelect.disabled = true;

    elements.analysisSelect.innerHTML =
        '<option value="">Loading analyses...</option>';

    try {

        const data = await apiRequest(
            "/analysis/business/" + BUSINESS_ID + "/runs"
        );

        analysisRuns = Array.isArray(data.runs) ? data.runs : [];

        renderAnalysisOptions();

    } catch (error) {

        console.error("Analysis runs loading error:", error);

        elements.analysisSelect.innerHTML =
            '<option value="">Unable to load analyses</option>';
            showMessage(error.message, "error");

    } finally {

        elements.analysisSelect.disabled = false;

    }

}


// =========================================
// RENDER ANALYSIS OPTIONS
// =========================================

function renderAnalysisOptions() {

    elements.analysisSelect.innerHTML = "";

    const completedRuns = analysisRuns.filter(function (run) {
        return run.status === "completed";
    });

    if (completedRuns.length === 0) {

        const option = document.createElement("option");

        option.value = "";
        option.textContent = "No completed analyses available";

        elements.analysisSelect.appendChild(option);

        currentRecommendations = [];

        updateStatistics();
        renderRecommendations([]);

        elements.generateButton.disabled = true;

        showMessage(
            "There are no completed analysis runs yet. Complete an analysis before generating recommendations.",
            "info"
        );

        return;
    }

    const defaultOption = document.createElement("option");

    defaultOption.value = "";
    defaultOption.textContent = "Select an analysis";

    elements.analysisSelect.appendChild(defaultOption);


    completedRuns.forEach(function (run) {

        const option = document.createElement("option");

        option.value = run.id;

        const dateText = run.created_at
            ? new Date(run.created_at).toLocaleString()
            : "Date unavailable";

        option.textContent =
            "Analysis #" + run.id + " - " + dateText;

        elements.analysisSelect.appendChild(option);

    });


    // Select the latest completed run
    const latestRun = completedRuns.reduce(function (latest, current) {
        return current.id > latest.id ? current : latest;
    });

    elements.analysisSelect.value = String(latestRun.id);

    loadRecommendations(latestRun.id);

}


// =========================================
// LOAD RECOMMENDATIONS
// =========================================

async function loadRecommendations(runId) {

    if (!runId) {
        return;
    }

    elements.recommendationsList.innerHTML =
        '<div class="recommendations-placeholder">Loading recommendations...</div>';

    elements.generateButton.disabled = true;

    try {

        const data = await apiRequest(
            "/analysis/recommendations/" + runId
        );

        currentRecommendations = Array.isArray(data.recommendations)
            ? data.recommendations
            : [];

        updateStatistics();

        renderRecommendations(getFilteredRecommendations());

        updateGenerateButton();

        clearMessage();

        if (currentRecommendations.length === 0) {

            showMessage(
                "No recommendations have been generated for this analysis yet. You can generate them using the button above.",
                "info"
            );

        }

    } catch (error) {

        console.error("Recommendations loading error:", error);

        currentRecommendations = [];

        updateStatistics();
        renderRecommendations([]);

        updateGenerateButton();

        showMessage(error.message, "error");

    }

}


// =========================================
// GENERATE RECOMMENDATIONS
// =========================================

async function generateRecommendations() {

    const runId = elements.analysisSelect.value;

    if (!runId) {

        showMessage(
            "Please select a completed analysis first.",
            "error"
        );

        return;
    }

    elements.generateButton.disabled = true;
    elements.generateButton.textContent = "Generating...";

    showMessage(
        "Generating recommendations. Please wait...",
        "info"
    );

    try {

        await apiRequest(
            "/analysis/recommendations/" + runId,
            {
                method: "POST"
            }
        );

        await loadRecommendations(runId);

        if (currentRecommendations.length > 0) {
            showMessage(
                "Recommendations are available for this analysis.",
                "success"
            );

        } else {

            showMessage(
                "The generation request completed, but no recommendations were returned.",
                "info"
            );

        }

    } catch (error) {

        console.error("Recommendation generation error:", error);

        showMessage(
            error.message,
            "error"
        );

    } finally {

        elements.generateButton.textContent =
            "✦ Generate Recommendations";

        updateGenerateButton();

    }

}


// =========================================
// UPDATE GENERATE BUTTON
// =========================================

function updateGenerateButton() {

    const runId = elements.analysisSelect.value;

    const run = analysisRuns.find(function (item) {
        return String(item.id) === String(runId);
    });

    const hasRecommendations = currentRecommendations.length > 0;

    elements.generateButton.disabled =
        !run || run.status !== "completed" || hasRecommendations;

    if (hasRecommendations) {

        elements.generateButton.textContent =
            "Recommendations Generated";

    } else {

        elements.generateButton.textContent =
            "✦ Generate Recommendations";

    }

}


// =========================================
// STATISTICS
// =========================================

function updateStatistics() {

    const total = currentRecommendations.length;

    const high = currentRecommendations.filter(function (item) {
        return String(item.priority).toLowerCase() === "high";
    }).length;

    const medium = currentRecommendations.filter(function (item) {
        return String(item.priority).toLowerCase() === "medium";
    }).length;

    const low = currentRecommendations.filter(function (item) {
        return String(item.priority).toLowerCase() === "low";
    }).length;

    elements.totalRecommendations.textContent = total;
    elements.highRecommendations.textContent = high;
    elements.mediumRecommendations.textContent = medium;
    elements.lowRecommendations.textContent = low;

}


// =========================================
// FILTER RECOMMENDATIONS
// =========================================

function getFilteredRecommendations() {

    const searchTerm = elements.recommendationSearch.value
        .trim()
        .toLowerCase();

    const selectedPriority = elements.priorityFilter.value;

    return currentRecommendations.filter(function (item) {

        const title = String(item.title || "").toLowerCase();
        const description = String(item.description || "").toLowerCase();
        const topic = String(item.related_topic || "").toLowerCase();

        const matchesSearch =
            title.includes(searchTerm) ||
            description.includes(searchTerm) ||
            topic.includes(searchTerm);

        const matchesPriority =
            selectedPriority === "all" ||
            String(item.priority).toLowerCase() === selectedPriority;

        return matchesSearch && matchesPriority;

    });

}


// =========================================
// RENDER RECOMMENDATIONS
// =========================================

function renderRecommendations(recommendations) {

    elements.recommendationsList.innerHTML = "";

    if (!recommendations || recommendations.length === 0) {

        const emptyState = document.createElement("div");

        emptyState.className = "recommendations-empty";

        const icon = document.createElement("div");
        icon.className = "empty-state-icon";
        icon.textContent = "✦";

        const heading = document.createElement("h3");
        heading.textContent = currentRecommendations.length === 0
            ? "No Recommendations Yet"
            : "No Matching Recommendations";

        const description = document.createElement("p");
        description.textContent = currentRecommendations.length === 0
            ? "Select an analysis and generate recommendations to see actionable business insights here."
            : "Try changing your search term or priority filter.";

        emptyState.appendChild(icon);
        emptyState.appendChild(heading);
        emptyState.appendChild(description);

        elements.recommendationsList.appendChild(emptyState);

        return;
    }


    recommendations.forEach(function (item, index) {

        const card = document.createElement("article");
        card.className = "recommendation-card";

        const cardTop = document.createElement("div");
        cardTop.className = "recommendation-card-top";

        const number = document.createElement("span");
        number.className = "recommendation-number";
        number.textContent = "RECOMMENDATION #" + (index + 1);

        const priority = document.createElement("span");

        const priorityValue = String(item.priority || "low").toLowerCase();

        priority.className =
            "priority-badge priority-" + priorityValue;

        priority.textContent = priorityValue + " priority";

        cardTop.appendChild(number);
        cardTop.appendChild(priority);


        const title = document.createElement("h3");
        title.textContent = item.title || "Untitled recommendation";

        const description = document.createElement("p");
        description.className = "recommendation-description";
        description.textContent = item.description || "No description available.";


        const footer = document.createElement("div");
        footer.className = "recommendation-card-footer";

        const topicLabel = document.createElement("span");
        topicLabel.className = "related-topic-label";
        topicLabel.textContent = "RELATED TOPIC";

        const topic = document.createElement("span");
        topic.className = "related-topic-value";
        topic.textContent = item.related_topic || "General";

        footer.appendChild(topicLabel);
        footer.appendChild(topic);

        card.appendChild(cardTop);
        card.appendChild(title);
        card.appendChild(description);
        card.appendChild(footer);

        elements.recommendationsList.appendChild(card);

    });

}


// =========================================
// MESSAGES
// =========================================

function showMessage(message, type) {

    elements.recommendationsMessage.hidden = false;

    elements.recommendationsMessage.className =
        "recommendations-message " + (type || "info");

    elements.recommendationsMessage.textContent = message;

}


function clearMessage() {

    elements.recommendationsMessage.hidden = true;

    elements.recommendationsMessage.textContent = "";

    elements.recommendationsMessage.className =
        "recommendations-message";

}


// =========================================
// MOBILE SIDEBAR
// =========================================

function setupSidebar() {

    if (!elements.mobileMenuButton || !elements.sidebar) {
        return;
    }

    elements.mobileMenuButton.addEventListener("click", function () {

        elements.sidebar.classList.toggle("open");

        if (elements.sidebarOverlay) {
            elements.sidebarOverlay.classList.toggle("show");
        }

    });


    if (elements.sidebarOverlay) {

        elements.sidebarOverlay.addEventListener("click", function () {

            elements.sidebar.classList.remove("open");
            elements.sidebarOverlay.classList.remove("show");

        });

    }

}