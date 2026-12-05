"use strict";

// API Configuration
var API_BASE_URL = "http://127.0.0.1:8000/api";
var BUSINESS_ID = 1;

// DOM Elements
var feedbackTableBody = document.getElementById("feedbackTableBody");
var feedbackMessage = document.getElementById("feedbackMessage");
var totalFeedbackElement = document.getElementById("totalFeedback");
var averageRatingElement = document.getElementById("averageRating");
var languageCountElement = document.getElementById("languageCount");
var recordCountElement = document.getElementById("recordCount");

var searchInput = document.getElementById("searchInput");
var ratingFilter = document.getElementById("ratingFilter");
var languageFilter = document.getElementById("languageFilter");

var refreshButton = document.getElementById("refreshButton");
var menuToggle = document.getElementById("menuToggle");
var sidebar = document.getElementById("sidebar");
var emptyState = document.getElementById("emptyState");

var addFeedbackForm = document.getElementById("addFeedbackForm");
var feedbackContent = document.getElementById("feedbackContent");
var feedbackProduct = document.getElementById("feedbackProduct");
var feedbackRating = document.getElementById("feedbackRating");
var feedbackLanguage = document.getElementById("feedbackLanguage");
var submitFeedbackButton = document.getElementById("submitFeedbackButton");
var formMessage = document.getElementById("formMessage");


var SOURCE_ID = 1;

// CSV Upload Elements
var csvUploadForm = document.getElementById("csvUploadForm");
var csvFileInput = document.getElementById("csvFileInput");
var uploadDropzone = document.getElementById("uploadDropzone");
var selectedFileElement = document.getElementById("selectedFile");
var uploadCsvButton = document.getElementById("uploadCsvButton");
var csvUploadMessage = document.getElementById("csvUploadMessage");

// Store API data
var allFeedback = [];

// Mobile Menu
menuToggle.addEventListener("click", function () {
    sidebar.classList.toggle("open");
});

// Show Message
function showMessage(message, type) {
    feedbackMessage.textContent = message;
    feedbackMessage.className = "feedback-message";

    if (type) {
        feedbackMessage.classList.add(type);
    }
}

// Format Date
function formatDate(dateValue) {
    if (!dateValue) {
        return "Unknown";
    }

    var date = new Date(dateValue);

    if (isNaN(date.getTime())) {
        return "Unknown";
    }

    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}

// Escape HTML to safely display API text
function escapeHTML(value) {
    return String(value == null ? "" : value).replace(
        /[&<>"']/g,
        function (character) {
            var entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        }
    );
}

// Update Summary Cards
function updateSummary(feedbackList) {
    var total = feedbackList.length;
    var ratingTotal = 0;
    var ratingCount = 0;
    var languages = [];

    feedbackList.forEach(function (item) {
        var rating = Number(item.rating);

        if (
            item.rating !== null &&
            item.rating !== undefined &&
            Number.isFinite(rating)
        ) {
            ratingTotal += rating;
            ratingCount++;
        }

        if (item.language) {
            var language = String(item.language).toLowerCase();

            if (languages.indexOf(language) === -1) {
                languages.push(language);
            }
        }
    });

    totalFeedbackElement.textContent = total;

    averageRatingElement.textContent = ratingCount > 0
        ? (ratingTotal / ratingCount).toFixed(1) + " / 5"
        : "N/A";

    languageCountElement.textContent = languages.length;

    recordCountElement.textContent =
        total + (total === 1 ? " record" : " records");
}

// Populate Language Filter
function updateLanguageFilter(feedbackList) {
    var currentValue = languageFilter.value;
    var languages = [];

    feedbackList.forEach(function (item) {
        if (item.language) {
            var language = String(item.language).toLowerCase();

            if (languages.indexOf(language) === -1) {
                languages.push(language);
            }
        }
    });

    languages.sort();

    languageFilter.innerHTML =
        '<option value="all">All Languages</option>';

    languages.forEach(function (language) {
        var option = document.createElement("option");

        option.value = language;
        option.textContent = language.toUpperCase();

        languageFilter.appendChild(option);
    });

    if (languages.indexOf(currentValue) !== -1) {
        languageFilter.value = currentValue;
    }
}

// Render Feedback Table
function renderFeedback(feedbackList) {
    feedbackTableBody.replaceChildren();
    recordCountElement.textContent =
        feedbackList.length +
        (feedbackList.length === 1 ? " record" : " records");

    if (feedbackList.length === 0) {
        emptyState.hidden = false;
        return;
    }

    emptyState.hidden = true;

    feedbackList.forEach(function (item) {
        var row = document.createElement("tr");

        var rating = Number(item.rating);
        var ratingText = Number.isFinite(rating)
            ? rating + " / 5"
            : "N/A";

        var productName = item.product_name || "Not specified";
        var language = item.language || "Unknown";

        row.innerHTML =
            '<td class="feedback-id">#' +
            escapeHTML(item.id) +
            '</td>' +

            '<td class="feedback-content">' +
            escapeHTML(item.content) +
            '</td>' +

            '<td class="product-name">' +
            escapeHTML(productName) +
            '</td>' +

            '<td class="rating">' +
            escapeHTML(ratingText) +
            '</td>' +

            '<td><span class="language-badge">' +
            escapeHTML(String(language).toUpperCase()) +
            '</span></td>' +

            '<td class="feedback-date">' +
            escapeHTML(formatDate(item.created_at)) +
            '</td>';

        feedbackTableBody.appendChild(row);
    });
}

// Search and Filter
function filterFeedback() {
    var searchTerm = searchInput.value.toLowerCase().trim();
    var selectedRating = ratingFilter.value;
    var selectedLanguage = languageFilter.value;

    var filteredFeedback = allFeedback.filter(function (item) {
        var content = String(item.content || "").toLowerCase();
        var product = String(item.product_name || "").toLowerCase();

        var matchesSearch =
            content.indexOf(searchTerm) !== -1 ||
            product.indexOf(searchTerm) !== -1;

        var matchesRating =
            selectedRating === "all" ||
            String(item.rating) === selectedRating;

        var matchesLanguage =
            selectedLanguage === "all" ||
            String(item.language || "").toLowerCase() === selectedLanguage;

        return matchesSearch && matchesRating && matchesLanguage;
    });

    renderFeedback(filteredFeedback);
}

// Load Feedback from API
async function loadFeedback() {
    refreshButton.disabled = true;
    refreshButton.textContent = "Loading...";

    showMessage("Loading feedback from database...", "");

    try {
        var response = await fetch(
            API_BASE_URL + "/feedback/?business_id=" + BUSINESS_ID
        );

        if (!response.ok) {
            throw new Error(
                "API request failed. Status: " + response.status
            );
        }

        var data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Unexpected API response format.");
        }

        allFeedback = data;

        updateSummary(allFeedback);
        updateLanguageFilter(allFeedback);
        filterFeedback();

        showMessage(
            "Feedback data loaded successfully.",
            "success"
        );

    } catch (error) {
        console.error("Feedback loading error:", error);

        showMessage(
            "Unable to load feedback. Check your backend connection.",
            "error"
        );

        feedbackTableBody.replaceChildren();
        emptyState.hidden = false;

        totalFeedbackElement.textContent = "—";
        averageRatingElement.textContent = "—";
        languageCountElement.textContent = "—";
        recordCountElement.textContent = "0 records";

    } finally {
        refreshButton.disabled = false;
        refreshButton.textContent = "↻ Refresh Data";
    }
}

// Event Listeners
searchInput.addEventListener("input", filterFeedback);
ratingFilter.addEventListener("change", filterFeedback);
languageFilter.addEventListener("change", filterFeedback);

refreshButton.addEventListener("click", loadFeedback);

addFeedbackForm.addEventListener("submit", addFeedback);

csvUploadForm.addEventListener("submit", uploadCSV);

// Add New Feedback
async function addFeedback(event) {
    event.preventDefault();

    var content = feedbackContent.value.trim();
    var productName = feedbackProduct.value.trim();
    var ratingValue = feedbackRating.value;
    var language = feedbackLanguage.value;

    if (!content) {
        formMessage.textContent = "Please enter feedback content.";
        formMessage.className = "feedback-message error";
        return;
    }

    var feedbackData = {
        business_id: BUSINESS_ID,
        source_id: SOURCE_ID,
        content: content,
        rating: ratingValue === "" ? null : Number(ratingValue),
        language: language || null,
        product_name: productName || null
    };

    submitFeedbackButton.disabled = true;
    submitFeedbackButton.textContent = "Saving...";

    formMessage.textContent = "";

    try {
        var response = await fetch(API_BASE_URL + "/feedback/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(feedbackData)
        });

        var result = await response.json();

        if (!response.ok) {
            var errorMessage = Array.isArray(result.detail)
                ? result.detail.map(function (error) {
                    return error.msg;
                }).join(", ")
                : result.detail || "Unable to save feedback.";

            throw new Error(errorMessage);
        }

        formMessage.textContent = "Feedback saved successfully!";
        formMessage.className = "feedback-message success";

        addFeedbackForm.reset();

        // Reload data from database
        await loadFeedback();

    } catch (error) {
        console.error("Add feedback error:", error);

        formMessage.textContent = error.message;
        formMessage.className = "feedback-message error";

    } finally {
        submitFeedbackButton.disabled = false;
        submitFeedbackButton.textContent = "Save Feedback";
    }
}

// CSV and Excel File Validation
function validateCSVFile(file) {
    if (!file) {
        return "Please select a CSV or XLSX file.";
    }

    const filename = file.name.toLowerCase();

    if (!filename.endsWith(".csv") && !filename.endsWith(".xlsx")) {
        return "Only CSV and XLSX files are allowed.";
    }

    if (file.size === 0) {
        return "The selected file is empty.";
    }

    if (file.size > 5 * 1024 * 1024) {
        return "File size must not exceed 5 MB.";
    }

    return null;
}

"use strict";

// =========================================
// API CONFIGURATION
// =========================================

var API_BASE_URL = "http://127.0.0.1:8000/api";
var BUSINESS_ID = 1;
var SOURCE_ID = 1;

// =========================================
// DOM ELEMENTS
// =========================================

var feedbackTableBody = document.getElementById("feedbackTableBody");
var feedbackMessage = document.getElementById("feedbackMessage");

var totalFeedbackElement = document.getElementById("totalFeedback");
var averageRatingElement = document.getElementById("averageRating");
var languageCountElement = document.getElementById("languageCount");
var recordCountElement = document.getElementById("recordCount");

var searchInput = document.getElementById("searchInput");
var ratingFilter = document.getElementById("ratingFilter");
var languageFilter = document.getElementById("languageFilter");

var refreshButton = document.getElementById("refreshButton");
var menuToggle = document.getElementById("menuToggle");
var sidebar = document.getElementById("sidebar");
var emptyState = document.getElementById("emptyState");

var addFeedbackForm = document.getElementById("addFeedbackForm");
var feedbackContent = document.getElementById("feedbackContent");
var feedbackProduct = document.getElementById("feedbackProduct");
var feedbackRating = document.getElementById("feedbackRating");
var feedbackLanguage = document.getElementById("feedbackLanguage");
var submitFeedbackButton = document.getElementById("submitFeedbackButton");
var formMessage = document.getElementById("formMessage");

// CSV and Excel elements
var csvUploadForm = document.getElementById("csvUploadForm");
var csvFileInput = document.getElementById("csvFileInput");
var uploadDropzone = document.getElementById("uploadDropzone");
var selectedFileElement = document.getElementById("selectedFile");
var uploadCsvButton = document.getElementById("uploadCsvButton");
var csvUploadMessage = document.getElementById("csvUploadMessage");

// Bulk delete elements
var selectAllFeedback = document.getElementById("selectAllFeedback");
var bulkActions = document.getElementById("bulkActions");
var selectedCountElement = document.getElementById("selectedCount");
var bulkDeleteButton = document.getElementById("bulkDeleteButton");

// =========================================
// DATA
// =========================================

var allFeedback = [];
var selectedFeedbackIds = new Set();
var visibleFeedbackIds = [];

// =========================================
// MOBILE MENU
// =========================================

menuToggle.addEventListener("click", function () {
    sidebar.classList.toggle("open");
});

// =========================================
// MESSAGES
// =========================================

function showMessage(message, type) {
    feedbackMessage.textContent = message;
    feedbackMessage.className = "feedback-message";

    if (type) {
        feedbackMessage.classList.add(type);
    }
}

// =========================================
// FORMAT DATE
// =========================================

function formatDate(dateValue) {
    if (!dateValue) {
        return "Unknown";
    }

    var date = new Date(dateValue);

    if (isNaN(date.getTime())) {
        return "Unknown";
    }

    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}

// =========================================
// ESCAPE HTML
// =========================================

function escapeHTML(value) {
    return String(value == null ? "" : value).replace(
        /[&<>"']/g,
        function (character) {
            var entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        }
    );
}

// =========================================
// UPDATE SUMMARY
// =========================================
function updateSummary(feedbackList) {
    var total = feedbackList.length;
    var ratingTotal = 0;
    var ratingCount = 0;
    var languages = [];

    feedbackList.forEach(function (item) {
        var rating = Number(item.rating);

        if (
            item.rating !== null &&
            item.rating !== undefined &&
            Number.isFinite(rating)
        ) {
            ratingTotal += rating;
            ratingCount++;
        }

        if (item.language) {
            var language = String(item.language).toLowerCase();

            if (languages.indexOf(language) === -1) {
                languages.push(language);
            }
        }
    });

    totalFeedbackElement.textContent = total;

    averageRatingElement.textContent = ratingCount > 0
        ? (ratingTotal / ratingCount).toFixed(1) + " / 5"
        : "N/A";

    languageCountElement.textContent = languages.length;

    recordCountElement.textContent =
        total + (total === 1 ? " record" : " records");
}

// =========================================
// UPDATE LANGUAGE FILTER
// =========================================

function updateLanguageFilter(feedbackList) {
    var currentValue = languageFilter.value;
    var languages = [];

    feedbackList.forEach(function (item) {
        if (item.language) {
            var language = String(item.language).toLowerCase();

            if (languages.indexOf(language) === -1) {
                languages.push(language);
            }
        }
    });

    languages.sort();

    languageFilter.innerHTML =
        '<option value="all">All Languages</option>';

    languages.forEach(function (language) {
        var option = document.createElement("option");

        option.value = language;
        option.textContent = language.toUpperCase();

        languageFilter.appendChild(option);
    });

    if (languages.indexOf(currentValue) !== -1) {
        languageFilter.value = currentValue;
    }
}

// =========================================
// SELECTION UI
// =========================================

function updateSelectionUI() {
    var selectedCount = selectedFeedbackIds.size;

    selectedCountElement.textContent = selectedCount;
    bulkDeleteButton.disabled = selectedCount === 0;

    var visibleSelectedCount = visibleFeedbackIds.filter(
        function (id) {
            return selectedFeedbackIds.has(id);
        }
    ).length;

    selectAllFeedback.checked =
        visibleFeedbackIds.length > 0 &&
        visibleSelectedCount === visibleFeedbackIds.length;

    selectAllFeedback.indeterminate =
        visibleSelectedCount > 0 &&
        visibleSelectedCount < visibleFeedbackIds.length;
}

// =========================================
// RENDER FEEDBACK TABLE
// =========================================

function renderFeedback(feedbackList) {
    feedbackTableBody.replaceChildren();

    visibleFeedbackIds = feedbackList.map(function (item) {
        return Number(item.id);
    });

    recordCountElement.textContent =
        feedbackList.length +
        (feedbackList.length === 1 ? " record" : " records");

    if (feedbackList.length === 0) {
        emptyState.hidden = false;
        updateSelectionUI();
        return;
    }

    emptyState.hidden = true;

    feedbackList.forEach(function (item) {
        var row = document.createElement("tr");

        var rating = Number(item.rating);

        var ratingText =
            item.rating !== null &&
            item.rating !== undefined &&
            Number.isFinite(rating)
                ? rating + " / 5"
                : "N/A";

        var productName = item.product_name || "Not specified";
        var language = item.language || "Unknown";

        row.innerHTML =
            '<td class="selection-cell">' +
                '<input type="checkbox" class="feedback-checkbox" ' +'data-feedback-id="' + escapeHTML(item.id) + '" ' +
                'aria-label="Select feedback ' + escapeHTML(item.id) + '" ' +
                (selectedFeedbackIds.has(Number(item.id)) ? "checked" : "") +
                '>' +
            '</td>' +

            '<td class="feedback-id">#' +
                escapeHTML(item.id) +
            '</td>' +

            '<td class="feedback-content">' +
                escapeHTML(item.content) +
            '</td>' +

            '<td class="product-name">' +
                escapeHTML(productName) +
            '</td>' +

            '<td class="rating">' +
                escapeHTML(ratingText) +
            '</td>' +

            '<td><span class="language-badge">' +
                escapeHTML(String(language).toUpperCase()) +
            '</span></td>' +

            '<td class="feedback-date">' +
                escapeHTML(formatDate(item.created_at)) +
            '</td>' +

            '<td class="feedback-actions">' +
                '<button type="button" ' +
                'class="delete-feedback-button" ' +
                'data-delete-id="' + escapeHTML(item.id) + '" ' +
                'aria-label="Delete feedback ' + escapeHTML(item.id) + '">' +
                    'Delete' +
                '</button>' +
            '</td>';

        feedbackTableBody.appendChild(row);
    });

    updateSelectionUI();
}

// =========================================
// SEARCH AND FILTER
// =========================================

function filterFeedback() {
    var searchTerm = searchInput.value.toLowerCase().trim();
    var selectedRating = ratingFilter.value;
    var selectedLanguage = languageFilter.value;

    var filteredFeedback = allFeedback.filter(function (item) {
        var content = String(item.content || "").toLowerCase();
        var product = String(item.product_name || "").toLowerCase();

        var matchesSearch =
            content.indexOf(searchTerm) !== -1 ||
            product.indexOf(searchTerm) !== -1;

        var matchesRating =
            selectedRating === "all" ||
            String(item.rating) === selectedRating;

        var matchesLanguage =
            selectedLanguage === "all" ||
            String(item.language || "").toLowerCase() === selectedLanguage;

        return matchesSearch && matchesRating && matchesLanguage;
    });

    renderFeedback(filteredFeedback);
}

// =========================================
// LOAD FEEDBACK
// =========================================

async function loadFeedback() {
    refreshButton.disabled = true;
    refreshButton.textContent = "Loading...";

    showMessage("Loading feedback from database...", "");

    try {
        var response = await fetch(
            API_BASE_URL + "/feedback/?business_id=" + BUSINESS_ID
        );

        if (!response.ok) {
            throw new Error(
                "API request failed. Status: " + response.status
            );
        }

        var data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Unexpected API response format.");
        }

        allFeedback = data;

        var existingIds = new Set(
            allFeedback.map(function (item) {
                return Number(item.id);
            })
        );

        selectedFeedbackIds.forEach(function (id) {
            if (!existingIds.has(id)) {
                selectedFeedbackIds.delete(id);
            }
        });

        updateSummary(allFeedback);
        updateLanguageFilter(allFeedback);
        filterFeedback();

        showMessage(
            "Feedback data loaded successfully.",
            "success"
        );

    } catch (error) {
        console.error("Feedback loading error:", error);

        showMessage(
            "Unable to load feedback. Check your backend connection.",
            "error"
        );

        feedbackTableBody.replaceChildren();
        emptyState.hidden = false;
        totalFeedbackElement.textContent = "—";
        averageRatingElement.textContent = "—";
        languageCountElement.textContent = "—";
        recordCountElement.textContent = "0 records";

        visibleFeedbackIds = [];
        selectedFeedbackIds.clear();
        updateSelectionUI();

    } finally {
        refreshButton.disabled = false;
        refreshButton.textContent = "↻ Refresh Data";
    }
}

// =========================================
// DELETE SINGLE FEEDBACK
// =========================================

async function deleteSingleFeedback(feedbackId) {
    var confirmed = window.confirm(
        "Are you sure you want to delete this feedback?"
    );

    if (!confirmed) {
        return;
    }

    try {
        var response = await fetch(
            API_BASE_URL + "/feedback/" + feedbackId,
            {
                method: "DELETE"
            }
        );

        var result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Unable to delete feedback."
            );
        }

        selectedFeedbackIds.delete(Number(feedbackId));

        showMessage(
            "Feedback deleted successfully.",
            "success"
        );

        await loadFeedback();

    } catch (error) {
        console.error("Delete feedback error:", error);

        showMessage(
            error.message || "An error occurred while deleting feedback.",
            "error"
        );
    }
}

// =========================================
// DELETE SELECTED FEEDBACK
// =========================================

async function deleteSelectedFeedback() {
    var idsToDelete = Array.from(selectedFeedbackIds);

    if (idsToDelete.length === 0) {
        return;
    }

    var confirmed = window.confirm(
        "Are you sure you want to delete " +
        idsToDelete.length +
        " selected feedback records? This action cannot be undone."
    );

    if (!confirmed) {
        return;
    }

    bulkDeleteButton.disabled = true;
    bulkDeleteButton.textContent = "Deleting...";

    var deletedIds = [];
    var failedIds = [];

    try {
        for (var i = 0; i < idsToDelete.length; i++) {
            var id = idsToDelete[i];

            try {
                var response = await fetch(
                    API_BASE_URL + "/feedback/" + id,
                    {
                        method: "DELETE"
                    }
                );

                if (!response.ok) {
                    failedIds.push(id);
                    continue;
                }

                deletedIds.push(id);

            } catch (error) {
                failedIds.push(id);
            }
        }

        deletedIds.forEach(function (id) {
            selectedFeedbackIds.delete(Number(id));
        });

        if (failedIds.length === 0) {
            showMessage(
                deletedIds.length + " feedback records deleted successfully.",
                "success"
            );
        } else {
            showMessage(
                deletedIds.length + " records deleted. " +
                failedIds.length + " records could not be deleted.",
                "error"
            );
        }

        await loadFeedback();

    } finally {
        bulkDeleteButton.disabled = false;
        bulkDeleteButton.textContent = "Delete Selected";
        updateSelectionUI();
    }
}

// =========================================
// TABLE EVENT DELEGATION
// =========================================

feedbackTableBody.addEventListener("change", function (event) {
    if (!event.target.classList.contains("feedback-checkbox")) {
        return;
    }

    var id = Number(event.target.dataset.feedbackId);

    if (event.target.checked) {
        selectedFeedbackIds.add(id);
    } else {
        selectedFeedbackIds.delete(id);
    }

    updateSelectionUI();
});

feedbackTableBody.addEventListener("click", function (event) {
    var deleteButton = event.target.closest(".delete-feedback-button");

    if (!deleteButton) {
        return;
    }
    var id = Number(deleteButton.dataset.deleteId);

    if (Number.isInteger(id)) {
        deleteSingleFeedback(id);
    }
});

// =========================================
// SELECT ALL VISIBLE FEEDBACK
// =========================================

selectAllFeedback.addEventListener("change", function () {
    if (selectAllFeedback.checked) {
        visibleFeedbackIds.forEach(function (id) {
            selectedFeedbackIds.add(id);
        });
    } else {
        visibleFeedbackIds.forEach(function (id) {
            selectedFeedbackIds.delete(id);
        });
    }

    renderFeedback(
        allFeedback.filter(function (item) {
            return visibleFeedbackIds.indexOf(Number(item.id)) !== -1;
        })
    );
});

// =========================================
// BULK DELETE BUTTON
// =========================================

bulkDeleteButton.addEventListener(
    "click",
    deleteSelectedFeedback
);

// =========================================
// EVENT LISTENERS
// =========================================

searchInput.addEventListener("input", filterFeedback);
ratingFilter.addEventListener("change", filterFeedback);
languageFilter.addEventListener("change", filterFeedback);

refreshButton.addEventListener("click", loadFeedback);

addFeedbackForm.addEventListener("submit", addFeedback);

csvUploadForm.addEventListener("submit", uploadCSV);

// =========================================
// ADD NEW FEEDBACK
// =========================================

async function addFeedback(event) {
    event.preventDefault();

    var content = feedbackContent.value.trim();
    var productName = feedbackProduct.value.trim();
    var ratingValue = feedbackRating.value;
    var language = feedbackLanguage.value;

    if (!content) {
        formMessage.textContent = "Please enter feedback content.";
        formMessage.className = "feedback-message error";
        return;
    }

    var feedbackData = {
        business_id: BUSINESS_ID,
        source_id: SOURCE_ID,
        content: content,
        rating: ratingValue === "" ? null : Number(ratingValue),
        language: language || null,
        product_name: productName || null
    };

    submitFeedbackButton.disabled = true;
    submitFeedbackButton.textContent = "Saving...";

    formMessage.textContent = "";

    try {
        var response = await fetch(API_BASE_URL + "/feedback/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(feedbackData)
        });

        var result = await response.json();

        if (!response.ok) {
            var errorMessage = Array.isArray(result.detail)
                ? result.detail.map(function (error) {
                    return error.msg;
                }).join(", ")
                : result.detail || "Unable to save feedback.";

            throw new Error(errorMessage);
        }

        formMessage.textContent = "Feedback saved successfully!";
        formMessage.className = "feedback-message success";

        addFeedbackForm.reset();

        await loadFeedback();

    } catch (error) {
        console.error("Add feedback error:", error);

        formMessage.textContent = error.message;
        formMessage.className = "feedback-message error";

    } finally {
        submitFeedbackButton.disabled = false;
        submitFeedbackButton.textContent = "Save Feedback";
    }
}

// =========================================
// CSV AND EXCEL VALIDATION
// =========================================

function validateCSVFile(file) {
    if (!file) {
        return "Please select a CSV or XLSX file.";
    }

    var filename = file.name.toLowerCase();

    if (
        !filename.endsWith(".csv") &&
        !filename.endsWith(".xlsx")
    ) {
        return "Only CSV and XLSX files are allowed.";
    }

    if (file.size === 0) {
        return "The selected file is empty.";
    }

    if (file.size > 5 * 1024 * 1024) {
        return "File size must not exceed 5 MB.";
    }

    return null;
}
// =========================================
// DISPLAY SELECTED FILE
// =========================================

function displaySelectedFile(file) {
    var error = validateCSVFile(file);

    if (error) {
        csvFileInput.value = "";
        selectedFileElement.textContent = error;
        selectedFileElement.classList.add("visible");

        csvUploadMessage.textContent = error;
        csvUploadMessage.className = "feedback-message error";
        return;
    }

    selectedFileElement.textContent =
        "Selected file: " + file.name +
        " (" + (file.size / 1024).toFixed(1) + " KB)";

    selectedFileElement.classList.add("visible");

    csvUploadMessage.textContent = "";
    csvUploadMessage.className = "feedback-message";
}

// =========================================
// FILE SELECTION
// =========================================

csvFileInput.addEventListener("change", function () {
    var file = csvFileInput.files[0];

    if (file) {
        displaySelectedFile(file);
    }
});

// =========================================
// DRAG AND DROP
// =========================================

uploadDropzone.addEventListener("dragover", function (event) {
    event.preventDefault();
    uploadDropzone.classList.add("drag-over");
});

uploadDropzone.addEventListener("dragleave", function (event) {
    event.preventDefault();
    uploadDropzone.classList.remove("drag-over");
});

uploadDropzone.addEventListener("drop", function (event) {
    event.preventDefault();
    uploadDropzone.classList.remove("drag-over");

    var file = event.dataTransfer.files[0];

    if (!file) {
        return;
    }

    var transfer = new DataTransfer();
    transfer.items.add(file);
    csvFileInput.files = transfer.files;

    displaySelectedFile(file);
});

// =========================================
// CSV AND EXCEL UPLOAD
// =========================================

async function uploadCSV(event) {
    event.preventDefault();

    var file = csvFileInput.files[0];
    var validationError = validateCSVFile(file);

    if (validationError) {
        csvUploadMessage.textContent = validationError;
        csvUploadMessage.className = "feedback-message error";
        return;
    }

    var formData = new FormData();

    formData.append("file", file);
    formData.append("business_id", BUSINESS_ID);
    formData.append("source_id", SOURCE_ID);

    uploadCsvButton.disabled = true;
    uploadCsvButton.textContent = "Importing...";

    csvUploadMessage.textContent =
        "Uploading and processing file...";

    csvUploadMessage.className = "feedback-message";

    try {
        var response = await fetch(
            API_BASE_URL + "/feedback/upload-csv",
            {
                method: "POST",
                body: formData
            }
        );

        var result = await response.json();

        if (!response.ok) {
            var errorMessage = Array.isArray(result.detail)
                ? result.detail.map(function (error) {
                    return error.msg;
                }).join(", ")
                : result.detail || "File upload failed.";

            throw new Error(errorMessage);
        }

        var message =
            "Import completed successfully! " +
            "Total rows: " + result.total_rows +
            " | Saved: " + result.saved_count +
            " | Invalid: " + result.invalid_count;

        if (
            result.invalid_feedback &&
            result.invalid_feedback.length > 0
        ) {
            message += "\n\nInvalid rows:\n";

            result.invalid_feedback.forEach(function (item) {
                message +=
                    "Row " + item.row + ": " +
                    item.reason + "\n";
            });
        }

        csvUploadMessage.textContent = message;
        csvUploadMessage.className =
            "feedback-message success";

        csvUploadForm.reset();

        selectedFileElement.textContent = "";
        selectedFileElement.classList.remove("visible");

        await loadFeedback();
        } catch (error) {
        console.error("File upload error:", error);

        csvUploadMessage.textContent = error.message;
        csvUploadMessage.className = "feedback-message error";

    } finally {
        uploadCsvButton.disabled = false;
        uploadCsvButton.textContent = "Import Feedback";
    }
}

// =========================================
// INITIAL LOAD
// =========================================

loadFeedback();