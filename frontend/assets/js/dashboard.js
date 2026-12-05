const API_BASE_URL = "http://127.0.0.1:8000/api";
const BUSINESS_ID = 1;

const businessNameElement = document.getElementById("businessName");
const dashboardMessage = document.getElementById("dashboardMessage");
const refreshButton = document.getElementById("refreshButton");
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");


// Mobile Menu
menuToggle.addEventListener("click", function () {
    sidebar.classList.toggle("open");
});


// Show Messages
function showMessage(message, type) {
    dashboardMessage.textContent = message;

    if (type === "error") {
        dashboardMessage.style.color = "#e45d68";
        dashboardMessage.style.background = "#fff0f1";
    } else if (type === "success") {
        dashboardMessage.style.color = "#20a779";
        dashboardMessage.style.background = "#e8f7f1";
    } else {
        dashboardMessage.style.color = "#6558d3";
        dashboardMessage.style.background = "#f4f2ff";
    }
}


// Update Statistics
function updateStatistics(data) {
    document.getElementById("totalFeedback").textContent =
        data.total_feedback || 0;

    document.getElementById("processedFeedback").textContent =
        data.processed_feedback || 0;

    document.getElementById("totalTopics").textContent =
        data.total_topics || 0;

    document.getElementById("totalRecommendations").textContent =
        data.total_recommendations || 0;
}


// Update Sentiment
function updateSentiment(data) {
    var distribution = data.sentiment_distribution || {};

    document.getElementById("positiveCount").textContent =
        distribution.positive || 0;

    document.getElementById("negativeCount").textContent =
        distribution.negative || 0;

    document.getElementById("neutralCount").textContent =
        distribution.neutral || 0;

    document.getElementById("mixedCount").textContent =
        distribution.mixed || 0;

    createSentimentChart(
        distribution.positive || 0,
        distribution.negative || 0,
        distribution.neutral || 0,
        distribution.mixed || 0
    );
}


// Sentiment Chart
function createSentimentChart(positive, negative, neutral, mixed) {
    var chart = document.getElementById("sentimentChart");

    var total = positive + negative + neutral + mixed;

    var colors = [
        "#20a779",
        "#e45d68",
        "#8990a5",
        "#e5a23b"
    ];

    var values = [positive, negative, neutral, mixed];

    var gradient = "#e9eaf0";

    if (total > 0) {
        var current = 0;
        var segments = [];

        for (var i = 0; i < values.length; i++) {
            var percentage = (values[i] / total) * 100;
            var start = current;
            var end = current + percentage;

            segments.push(
                colors[i] + " " + start + "% " + end + "%"
            );

            current = end;
        }

        gradient = segments.join(", ");
    }

    var donut = document.createElement("div");

    donut.style.width = "175px";
    donut.style.height = "175px";
    donut.style.maxWidth = "100%";
    donut.style.borderRadius = "50%";
    donut.style.display = "grid";
    donut.style.placeItems = "center";
    donut.style.background = "conic-gradient(" + gradient + ")";

    var center = document.createElement("div");

    center.style.width = "125px";
    center.style.height = "125px";
    center.style.borderRadius = "50%";
    center.style.background = "#ffffff";
    center.style.display = "flex";
    center.style.flexDirection = "column";
    center.style.alignItems = "center";
    center.style.justifyContent = "center";

    var totalValue = document.createElement("strong");
    totalValue.textContent = total;
    totalValue.style.fontSize = "27px";

    var label = document.createElement("span");
    label.textContent = "Total Reviews";
    label.style.marginTop = "5px";
    label.style.fontSize = "10px";

    center.appendChild(totalValue);
    center.appendChild(label);

    donut.appendChild(center);

    chart.replaceChildren(donut);
}
// Render Topics
function renderTopics(topics) {
    var topicsList = document.getElementById("topicsList");

    topicsList.replaceChildren();

    if (!topics || topics.length === 0) {
        var empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No customer topics found.";

        topicsList.appendChild(empty);
        return;
    }

    topics.forEach(function (topic) {
        var item = document.createElement("article");
        item.className = "topic-item";

        var name = document.createElement("h4");
        name.className = "topic-name";
        name.textContent = topic.topic_name;

        var meta = document.createElement("p");
        meta.className = "topic-meta";

        var score = Number(topic.relevance_score);

        if (Number.isFinite(score)) {
            meta.textContent =
                "Relevance score: " + Math.round(score * 100) + "%";
        } else {
            meta.textContent = "Customer discussion topic";
        }

        var badge = document.createElement("span");
        var sentiment = topic.sentiment || "neutral";

        badge.className = "sentiment-badge " + sentiment;
        badge.textContent = sentiment;

        item.appendChild(name);
        item.appendChild(meta);
        item.appendChild(badge);

        topicsList.appendChild(item);
    });
}


// Render Recommendations
function renderRecommendations(recommendations) {
    var list = document.getElementById("recommendationsList");

    list.replaceChildren();

    if (!recommendations || recommendations.length === 0) {
        var empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No recommendations available.";

        list.appendChild(empty);
        return;
    }

    recommendations.forEach(function (recommendation) {
        var item = document.createElement("article");
        item.className = "recommendation-item";

        var title = document.createElement("h4");
        title.className = "recommendation-title";
        title.textContent = recommendation.title;

        var description = document.createElement("p");
        description.className = "recommendation-description";

        description.textContent =
            recommendation.description ||
            ("Related topic: " +
                (recommendation.related_topic || "General improvement"));

        var badge = document.createElement("span");
        var priority = recommendation.priority || "medium";

        badge.className = "priority-badge " + priority;
        badge.textContent = priority + " priority";

        item.appendChild(title);
        item.appendChild(description);
        item.appendChild(badge);

        list.appendChild(item);
    });
}


// Update Analysis Status
function updateAnalysisStatus(data) {
    document.getElementById("latestRunId").textContent =
        data.latest_run_id || "—";

    document.getElementById("runTotalFeedback").textContent =
        data.total_feedback || 0;

    document.getElementById("runProcessedFeedback").textContent =
        data.processed_feedback || 0;
}


// Load Dashboard
async function loadDashboard() {
    refreshButton.disabled = true;
    refreshButton.classList.add("loading");

    showMessage("Loading dashboard data...", "info");

    try {
        var response = await fetch(
            API_BASE_URL + "/analysis/business/" +
            BUSINESS_ID + "/dashboard"
        );

        if (!response.ok) {
            throw new Error("Server error: " + response.status);
        }

        var data = await response.json();

        businessNameElement.textContent =
            data.business_name || "My Business";

        // Always update statistics, even without a completed analysis
        updateStatistics(data);

        // Show statistics section
        document.getElementById("statsSection").hidden = false;

        if (!data.latest_run_id) {

            document.getElementById("analyticsSection").hidden = true;
            document.getElementById("topicsSection").hidden = true;

            updateAnalysisStatus(data);

            showMessage(
                data.message || "No completed analysis is available yet.",
                "info"
            );

            return;
        }

        updateSentiment(data);
        updateAnalysisStatus(data);

        renderTopics(data.topics);
        renderRecommendations(data.recommendations);

        document.getElementById("analyticsSection").hidden = false;
        document.getElementById("topicsSection").hidden = false;

        showMessage("Dashboard loaded successfully.", "success");

        updateStatistics(data);
        updateSentiment(data);
        updateAnalysisStatus(data);

        renderTopics(data.topics);
        renderRecommendations(data.recommendations);

        document.getElementById("statsSection").hidden = false;
        document.getElementById("analyticsSection").hidden = false;
        document.getElementById("topicsSection").hidden = false;

        showMessage("Dashboard loaded successfully.", "success");

    } catch (error) {
        console.error("Dashboard Error:", error);

        showMessage(
            "Unable to load dashboard. Check your backend connection.",
            "error"
        );

    } finally {
        refreshButton.disabled = false;
        refreshButton.classList.remove("loading");
    }
}


// Refresh Button
refreshButton.addEventListener("click", loadDashboard);


// Initial Load
loadDashboard();