"use strict";

// ==========================================
// CONFIGURATION
// ==========================================

const API_BASE_URL = "http://127.0.0.1:8000/api";
const BUSINESS_ID = 1;

// ==========================================
// DOM ELEMENTS
// ==========================================

const elements = {
    sidebar: document.getElementById("sidebar"),
    menuToggle: document.getElementById("menuToggle"),

    businessName: document.getElementById("businessName"),
    refreshButton: document.getElementById("refreshButton"),

    analyticsMessage: document.getElementById("analyticsMessage"),
    analyticsContent: document.getElementById("analyticsContent"),

    analysisRunSelect: document.getElementById("analysisRunSelect"),
    runStatus: document.getElementById("runStatus"),
    runDate: document.getElementById("runDate"),

    analyzedFeedback: document.getElementById("analyzedFeedback"),
    extractedTopics: document.getElementById("extractedTopics"),
    averageConfidence: document.getElementById("averageConfidence"),
    recommendationCount: document.getElementById("recommendationCount"),

    sentimentChart: document.getElementById("sentimentChart"),

    positiveCount: document.getElementById("positiveCount"),
    negativeCount: document.getElementById("negativeCount"),
    neutralCount: document.getElementById("neutralCount"),
    mixedCount: document.getElementById("mixedCount"),

    runId: document.getElementById("runId"),
    runStatusDetail: document.getElementById("runStatusDetail"),
    totalFeedback: document.getElementById("totalFeedback"),
    processedFeedback: document.getElementById("processedFeedback"),
    analysisDate: document.getElementById("analysisDate"),

    topicsList: document.getElementById("topicsList"),
    feedbackResults: document.getElementById("feedbackResults"),
    recommendationsList: document.getElementById("recommendationsList"),
    resultsCount: document.getElementById("resultsCount")
};

// ==========================================
// APPLICATION STATE
// ==========================================

let analysisRuns = [];
let currentRunId = null;

// ==========================================
// GENERAL HELPERS
// ==========================================

function setText(element, value) {
    if (element) {
        element.textContent = value;
    }
}

function escapeHTML(value) {
    const characters = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    };

    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        return characters[char];
    });
}

function formatDate(value) {
    if (!value) {
        return "Not available";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleString();
}

function formatPercentage(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return (number * 100).toFixed(1) + "%";
}

function getSentiment(value) {
    const allowed = ["positive", "negative", "neutral", "mixed"];

    return allowed.includes(value) ? value : "neutral";
}

// ==========================================
// API REQUEST
// ==========================================

async function apiRequest(endpoint) {
    const response = await fetch(API_BASE_URL + endpoint, {
        method: "GET",
        headers: {
            "Accept": "application/json"
        }
    });

    if (!response.ok) {
        let message = "HTTP Error " + response.status;

        try {
            const errorData = await response.json();
            message = errorData.detail || message;
        } catch (error) {
            // Keep the original HTTP error.
        }

        throw new Error(message);
    }

    return await response.json();
}

// ==========================================
// PAGE MESSAGES
// ==========================================
function showMessage(message, type) {
    if (elements.analyticsMessage) {
        elements.analyticsMessage.textContent = message;
        elements.analyticsMessage.className =
            "analytics-message " + (type || "info");

        elements.analyticsMessage.style.display = "block";
    }

    if (elements.analyticsContent) {
        elements.analyticsContent.style.display = "none";
    }
}

function showContent() {
    if (elements.analyticsMessage) {
        elements.analyticsMessage.style.display = "none";
    }

    if (elements.analyticsContent) {
        elements.analyticsContent.hidden = false;
        elements.analyticsContent.style.display = "block";
    }
}

// ==========================================
// BUSINESS INFORMATION
// ==========================================

async function loadBusinessInformation() {
    const data = await apiRequest(
        "/analysis/business/" + BUSINESS_ID + "/dashboard"
    );

    setText(
        elements.businessName,
        data.business_name || "FeedbackLens Business"
    );

    return data;
}
 
// ==========================================
// ANALYSIS HISTORY
// ==========================================

async function loadAnalysisRuns() {
    showMessage("Loading Analysis History...", "info");

    const data = await apiRequest(
        "/analysis/business/" + BUSINESS_ID + "/runs"
    );

    analysisRuns = Array.isArray(data)
        ? data
        : (data.runs || []);

    if (!elements.analysisRunSelect) {
        if (analysisRuns.length > 0) {
            await loadSelectedRun(analysisRuns[0].id);
        }
        return;
    }

    elements.analysisRunSelect.innerHTML = "";

    if (analysisRuns.length === 0) {
        currentRunId = null;

        elements.analysisRunSelect.innerHTML =
            '<option value="">No analysis history available</option>';

        showMessage(
            "No analysis history found. Please run an analysis first.",
            "info"
        );

        return;
    }

    analysisRuns.forEach(function (run) {
        const option = document.createElement("option");

        option.value = run.id;

        option.textContent =
            "Run #" + run.id +
            " - " +
            formatDate(run.created_at);

        elements.analysisRunSelect.appendChild(option);
    });

    const selectedRun =
        analysisRuns.find(function (run) {
            return run.status === "completed";
        }) || analysisRuns[0];

    elements.analysisRunSelect.value = selectedRun.id;

    await loadSelectedRun(selectedRun.id);
}

// ==========================================
// LOAD SELECTED ANALYSIS
// ==========================================

async function loadSelectedRun(runId) {
    if (!runId) {
        return;
    }

    const run = analysisRuns.find(function (item) {
        return String(item.id) === String(runId);
    });

    if (!run) {
        showMessage("Selected analysis run was not found.", "error");
        return;
    }

    currentRunId = runId;

    showMessage("Loading analysis results...", "info");

    try {
        const [resultsData, recommendationsData] = await Promise.all([
            apiRequest("/analysis/runs/" + runId + "/results"),
            apiRequest("/analysis/recommendations/" + runId)
        ]);

        const results = Array.isArray(resultsData)
            ? resultsData
            : (resultsData.results || []);

        const recommendations = Array.isArray(recommendationsData)
            ? recommendationsData
            : (recommendationsData.recommendations || []);

        renderRunInformation(run);
        renderAnalysisResults(results);
        renderRecommendations(recommendations);

        showContent();

    } catch (error) {
        console.error("Analysis loading error:", error);

        showMessage(
            "Unable to load analysis results: " + error.message,
            "error"
        );
    }
}
// ==========================================
// RUN INFORMATION
// ==========================================

function renderRunInformation(run) {
    setText(elements.runId, "#" + run.id);
    setText(elements.runStatusDetail, run.status);

    setText(
        elements.runStatus,
        String(run.status || "unknown").toUpperCase()
    );

    setText(elements.totalFeedback, run.total_feedback ?? 0);
    setText(elements.processedFeedback, run.processed_feedback ?? 0);
    setText(elements.analyzedFeedback, run.processed_feedback ?? 0);

    const date = formatDate(
        run.completed_at || run.created_at
    );

    setText(elements.runDate, "Completed: " + date);
    setText(elements.analysisDate, date);
}

// ==========================================
// ANALYSIS RESULTS
// ==========================================

function renderAnalysisResults(results) {
    if (!Array.isArray(results)) {
        results = [];
    }

    setText(elements.resultsCount, results.length + " Results");

    const sentiments = {
        positive: 0,
        negative: 0,
        neutral: 0,
        mixed: 0
    };

    let totalConfidence = 0;
    let confidenceCount = 0;

    const topics = [];

    results.forEach(function (result) {
        const sentiment = getSentiment(result.sentiment);

        sentiments[sentiment]++;

        const confidence = Number(result.confidence);

        if (
            result.confidence !== null &&
            result.confidence !== undefined &&
            Number.isFinite(confidence)
        ) {
            totalConfidence += confidence;
            confidenceCount++;
        }

        if (Array.isArray(result.topics)) {
            result.topics.forEach(function (topic) {
                topics.push(topic);
            });
        }
    });

    setText(elements.positiveCount, sentiments.positive);
    setText(elements.negativeCount, sentiments.negative);
    setText(elements.neutralCount, sentiments.neutral);
    setText(elements.mixedCount, sentiments.mixed);

    setText(elements.extractedTopics, topics.length);

    const average = confidenceCount > 0
        ? totalConfidence / confidenceCount
        : null;

    setText(
        elements.averageConfidence,
        average === null ? "—" : formatPercentage(average)
    );

    renderSentimentChart(sentiments, results.length);
    renderTopics(topics);
    renderFeedbackResults(results);
}

// ==========================================
// SENTIMENT CHART
// ==========================================

function renderSentimentChart(sentiments, total) {
    if (!elements.sentimentChart) {
        return;
    }

    const colors = {
        positive: "#20b889",
        negative: "#ed7181",
        neutral: "#7b9be8",
        mixed: "#e9ad55"
    };

    const parts = [];
    let position = 0;

Object.keys(sentiments).forEach(function (key) {
        const count = sentiments[key];

        if (count <= 0 || total <= 0) {
            return;
        }

        const start = position;
        position += (count / total) * 100;

        parts.push(
            colors[key] + " " + start + "% " + position + "%"
        );
    });

    const gradient = total > 0
        ? parts.join(", ")
        : "#ededf3 0% 100%";

    elements.sentimentChart.style.background =
        "conic-gradient(" + gradient + ")";

    elements.sentimentChart.innerHTML =
        '<div class="sentiment-chart-inner">' +
            "<strong>" + total + "</strong>" +
            "<span>Analyzed</span>" +
        "</div>";
}

// ==========================================
// EXTRACTED TOPICS
// ==========================================

function renderTopics(topics) {
    if (!elements.topicsList) {
        return;
    }

    if (!Array.isArray(topics) || topics.length === 0) {
        elements.topicsList.innerHTML =
            '<div class="empty-state">' +
            "No topics were extracted from this analysis." +
            "</div>";

        return;
    }

    elements.topicsList.innerHTML = topics.map(function (topic) {
        const sentiment = getSentiment(topic.sentiment);

        const score = Number(topic.relevance_score);

        const validScore = Number.isFinite(score)
            ? Math.max(0, Math.min(1, score))
            : 0;

        return `
            <article class="topic-card">

                <div class="topic-card-top">
                    <h4>${escapeHTML(topic.topic_name)}</h4>

                    <span class="topic-sentiment ${sentiment}">
                        ${sentiment}
                    </span>
                </div>

                <div class="topic-progress">
                    <div class="topic-progress-bar"
                         style="width: ${validScore * 100}%">
                    </div>
                </div>

                <div class="topic-score">
                    <span>Relevance score</span>
                    <strong>${formatPercentage(validScore)}</strong>
                </div>

            </article>`
        ;
    }).join("");
}

// ==========================================
// INDIVIDUAL FEEDBACK RESULTS
// ==========================================

function renderFeedbackResults(results) {
    if (!elements.feedbackResults) {
        return;
    }

    if (!Array.isArray(results) || results.length === 0) {
        elements.feedbackResults.innerHTML =
            '<div class="empty-state">' +
            "No feedback analysis results found." +
            "</div>";

        return;
    }

    elements.feedbackResults.innerHTML = results.map(function (result) {
        const sentiment = getSentiment(result.sentiment);
        const confidence = formatPercentage(result.confidence);

        let topicsHTML = "";

        if (Array.isArray(result.topics)) {
            topicsHTML = result.topics.map(function (topic) {
                return (
                    '<span class="related-topic-tag">' +
                    escapeHTML(topic.topic_name) +
                    "</span>"
                );
            }).join("");
        }

        return `
            <article class="feedback-result-card">

                <div class="feedback-result-header">
                    <div class="feedback-result-meta">

                        <span class="feedback-id">
                            Feedback #${escapeHTML(result.feedback_id)}
                        </span>

                        <span class="sentiment-tag ${sentiment}">
                            ${sentiment}
                        </span>

                    </div>
                </div>

                <div class="original-feedback">
                    ${escapeHTML(
                        result.feedback_content || "Original feedback unavailable"
                    )}
                </div>

                <div class="feedback-summary">
                    <strong>AI Summary:</strong>

Zeinab Khalili, [12/4/2026 2:32 PM]
<p>
                        ${escapeHTML(
                            result.summary || "No summary available."
                        )}
                    </p>
                </div>

                <div class="recommendation-meta">
                    ${topicsHTML}
                </div>

                <div class="feedback-result-footer">

                    <span class="confidence-label">
                        AI Confidence
                    </span>

                    <strong class="confidence-value">
                        ${confidence}
                    </strong>

                    <span class="feedback-language">
                        ${escapeHTML(
                            result.detected_language || "Unknown language"
                        )}
                    </span>

                </div>

            </article>
        `;
    }).join("");
}

// ==========================================
// AI RECOMMENDATIONS
// ==========================================

function renderRecommendations(recommendations) {
    if (!elements.recommendationsList) {
        return;
    }

    if (!Array.isArray(recommendations)) {
        recommendations = [];
    }

    setText(elements.recommendationCount, recommendations.length);

    if (recommendations.length === 0) {
        elements.recommendationsList.innerHTML =
            '<div class="empty-state">' +
            "No recommendations have been generated." +
            "</div>";

        return;
    }

    elements.recommendationsList.innerHTML =
        recommendations.map(function (item) {
            const allowedPriorities = ["high", "medium", "low"];

            const priority = allowedPriorities.includes(item.priority)
                ? item.priority
                : "medium";

            let relatedTopicHTML = "";

            if (item.related_topic) {
                relatedTopicHTML =
                    '<span class="related-topic-tag">' +
                    escapeHTML(item.related_topic) +
                    "</span>";
            }

            return `
                <article class="recommendation-card">

                    <div class="recommendation-icon">
                        ✧
                    </div>

                    <div class="recommendation-body">

                        <h4>${escapeHTML(item.title)}</h4>

                        <p>
                            ${escapeHTML(item.description)}
                        </p>

                        <div class="recommendation-meta">

                            <span class="priority-tag ${priority}">
                                ${priority} priority
                            </span>

                            ${relatedTopicHTML}

                        </div>

                    </div>

                </article>`
            ;
        }).join("");
}

// ==========================================
// REFRESH
// ==========================================

async function refreshAnalytics() {
    if (elements.refreshButton) {
        elements.refreshButton.disabled = true;
        elements.refreshButton.textContent = "Refreshing...";
    }

    try {
        await loadBusinessInformation();
        await loadAnalysisRuns();

    } catch (error) {
        console.error("Refresh error:", error);

        showMessage(
            "Unable to refresh analytics: " + error.message,
            "error"
        );

    } finally {
        if (elements.refreshButton) {
            elements.refreshButton.disabled = false;
            elements.refreshButton.textContent = "↻ Refresh Analysis";
        }
    }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

if (elements.analysisRunSelect) {
    elements.analysisRunSelect.addEventListener(
        "change",
        function () {
            loadSelectedRun(this.value);
        }
    );
}

if (elements.refreshButton) {
    elements.refreshButton.addEventListener(
        "click",
        refreshAnalytics
    );
}

if (elements.menuToggle && elements.sidebar) {
    elements.menuToggle.addEventListener("click", function () {
        elements.sidebar.classList.toggle("open");
    });
}

document.addEventListener("click", function (event) {
    if (
        window.innerWidth <= 768 &&
        elements.sidebar &&
        elements.menuToggle &&
        elements.sidebar.classList.contains("open") &&
        !elements.sidebar.contains(event.target) &&
        !elements.menuToggle.contains(event.target)
    ) {
        elements.sidebar.classList.remove("open");
    }
});

// ==========================================
// INITIALIZATION
// ==========================================

async function initializeAnalytics() {
    showMessage("Loading AI analytics...", "info");

    try {
        await loadBusinessInformation();
        await loadAnalysisRuns();

    } catch (error) {
        console.error("Initialization error:", error);

        showMessage(
            "Unable to load analytics: " + error.message,
            "error"
        );
    }
}

initializeAnalytics();