const API_BASE_URL = "http://127.0.0.1:8000/api";
const BUSINESS_ID = 1;

document.addEventListener("DOMContentLoaded", () => {
    initializeSettings();
});

async function initializeSettings() {
    setupTabs();
    setupSidebar();
    setupPreferences();
    setupBusinessForm();

    await loadBusinessInformation();
    await loadFeedbackSources();
}


// =========================================
// DOM ELEMENTS
// =========================================

const businessForm = document.getElementById("businessForm");
const businessName = document.getElementById("businessName");
const businessDescription = document.getElementById("businessDescription");
const businessEmail = document.getElementById("businessEmail");
const businessWebsite = document.getElementById("businessWebsite");

const businessMessage = document.getElementById("businessMessage");
const sourceList = document.getElementById("sourceList");
const sourcesMessage = document.getElementById("sourcesMessage");

const preferencesForm = document.getElementById("preferencesForm");
const emailNotifications = document.getElementById("emailNotifications");
const analysisAlerts = document.getElementById("analysisAlerts");
const languagePreference = document.getElementById("languagePreference");


// =========================================
// MESSAGE HELPERS
// =========================================

function showMessage(element, message, type = "success") {
    if (!element) return;

    element.textContent = message;
    element.className = `settings-feedback ${type}`;
    element.hidden = false;
}

function hideMessage(element) {
    if (!element) return;

    element.textContent = "";
    element.hidden = true;
}

async function handleApiResponse(response) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail || "Something went wrong. Please try again."
        );
    }

    return data;
}


// =========================================
// SETTINGS TABS
// =========================================
function setupTabs() {
    const tabButtons = document.querySelectorAll(
        ".settings-nav-item[data-section]"
    );

    const sections = document.querySelectorAll(
        ".settings-section"
    );

    function activateTab(sectionName) {
        const targetSectionId = sectionName + "Section";

        const targetExists = Array.from(sections).some(
            section => section.id === targetSectionId
        );

        if (!targetExists) {
            sectionName = "business";
        }

        const finalSectionId = sectionName + "Section";

        sections.forEach(section => {
            const isSelected = section.id === finalSectionId;

            section.hidden = !isSelected;
            section.classList.toggle("active", isSelected);
        });

        tabButtons.forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.section === sectionName
            );
        });

        sessionStorage.setItem(
            "feedbacklens_active_settings_tab",
            sectionName
        );
    }

    tabButtons.forEach(button => {
        button.addEventListener("click", () => {
            activateTab(button.dataset.section);
        });
    });

    // Restore the last selected tab after page reload
    const savedTab = sessionStorage.getItem(
        "feedbacklens_active_settings_tab"
    );

    activateTab(savedTab || "business");
}

// =========================================
// SIDEBAR
// =========================================

function setupSidebar() {
    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menuToggle");

    if (menuToggle && sidebar) {
        menuToggle.addEventListener("click", () => {
            sidebar.classList.toggle("active");
        });
    }

    document.querySelectorAll(".menu-item").forEach(item => {
        item.addEventListener("click", () => {
            document.querySelectorAll(".menu-item").forEach(menuItem => {
                menuItem.classList.remove("active");
            });

            item.classList.add("active");
        });
    });
}


// =========================================
// BUSINESS INFORMATION
// =========================================

async function loadBusinessInformation() {
    try {
        const response = await fetch(
            `${API_BASE_URL}/settings/business/${BUSINESS_ID}`
        );

        const business = await handleApiResponse(response);

        if (businessName) {
            businessName.value = business.name || "";
        }

        if (businessDescription) {
            businessDescription.value = business.description || "";
        }

        if (businessEmail) {
            businessEmail.value = business.email || "";
        }
        if (businessWebsite) {
            businessWebsite.value = business.website || "";
        }

        const industryField = document.getElementById("businessIndustry");

        if (industryField) {
            industryField.value = business.industry || "";
        }

        hideMessage(businessMessage);

    } catch (error) {
        showMessage(
            businessMessage,
            `Could not load business information: ${error.message}`,
            "error"
        );
    }
}


function setupBusinessForm() {
    if (!businessForm) return;

    businessForm.addEventListener("submit", async event => {
        event.preventDefault();

        hideMessage(businessMessage);

        const payload = {
            name: businessName?.value.trim(),
            description: businessDescription?.value.trim() || null,
            email: businessEmail?.value.trim() || null,
            website: businessWebsite?.value.trim() || null
        };

        const industryField = document.getElementById("businessIndustry");

        if (industryField) {
            payload.industry = industryField.value.trim() || null;
        }

        if (!payload.name) {
            showMessage(
                businessMessage,
                "Business name is required.",
                "error"
            );
            return;
        }

        const saveButton = document.getElementById("saveBusinessButton");

        if (saveButton) {
            saveButton.disabled = true;
            saveButton.textContent = "Saving...";
        }

        try {
            const response = await fetch(
                `${API_BASE_URL}/settings/business/${BUSINESS_ID}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                }
            );

            const result = await handleApiResponse(response);

            showMessage(
                businessMessage,
                result.message || "Business information saved successfully.",
                "success"
            );

        } catch (error) {
            showMessage(
                businessMessage,
                error.message,
                "error"
            );

        } finally {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = "Save Changes";
            }
        }
    });
}


// =========================================
// FEEDBACK SOURCES
// =========================================

async function loadFeedbackSources() {
    if (!sourceList) return;

    sourceList.innerHTML = "<p>Loading feedback sources...</p>";

    try {
        const response = await fetch(
            `${API_BASE_URL}/settings/sources`
        );

        const data = await handleApiResponse(response);

        renderFeedbackSources(data.sources || []);

    } catch (error) {
        sourceList.innerHTML = "";

        showMessage(
            sourcesMessage,
            `Could not load feedback sources: ${error.message}`,
            "error"
        );
    }
}


function renderFeedbackSources(sources) {
    if (!sourceList) return;

    sourceList.innerHTML = "";

    const addSection = document.createElement("div");
    addSection.className = "source-create-form";

    const title = document.createElement("h3");
    title.textContent = "Add New Source";

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = "Source name";
    nameInput.maxLength = 150;
    nameInput.className = "source-input";

    const descriptionInput = document.createElement("textarea");
    descriptionInput.placeholder = "Source description";
    descriptionInput.rows = 2;
    descriptionInput.className = "source-input";

    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.textContent = "Add Source";
    addButton.className = "settings-save-button";
    addButton.addEventListener("click", async () => {
        await createFeedbackSource(
            nameInput.value,
            descriptionInput.value,
            addButton
        );
    });

    addSection.append(title, nameInput, descriptionInput, addButton);
    sourceList.appendChild(addSection);

    if (sources.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.textContent = "No feedback sources have been created yet.";
        sourceList.appendChild(emptyMessage);
        return;
    }

    sources.forEach(source => {
        sourceList.appendChild(createSourceCard(source));
    });
}


function createSourceCard(source) {
    const card = document.createElement("article");
    card.className = "source-card";

    const heading = document.createElement("h3");
    heading.textContent = source.name;

    const description = document.createElement("p");
    description.textContent = source.description || "No description provided.";

    const status = document.createElement("span");
    status.textContent = source.is_active ? "Active" : "Inactive";
    status.className = source.is_active ? "source-status active" : "source-status inactive";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.className = "source-action-button";

    editButton.addEventListener("click", () => {
        showSourceEditForm(card, source);
    });

    const toggleButton = document.createElement("button");
    toggleButton.type = "button";
    toggleButton.textContent = source.is_active ? "Deactivate" : "Activate";
    toggleButton.className = "source-action-button";

    toggleButton.addEventListener("click", async () => {
        await updateFeedbackSource(source.id, {
            is_active: !source.is_active
        });
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.className = "source-delete-button";

    deleteButton.addEventListener("click", async () => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${source.name}"?`
        );

        if (confirmed) {
            await deleteFeedbackSource(source.id);
        }
    });

    const actions = document.createElement("div");
    actions.className = "source-actions";

    actions.append(editButton, toggleButton, deleteButton);
    card.append(heading, description, status, actions);

    return card;
}


function showSourceEditForm(card, source) {
    card.innerHTML = "";

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.value = source.name;
    nameInput.className = "source-input";

    const descriptionInput = document.createElement("textarea");
    descriptionInput.value = source.description || "";
    descriptionInput.rows = 2;
    descriptionInput.className = "source-input";

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.textContent = "Save";
    saveButton.className = "settings-save-button";

    saveButton.addEventListener("click", async () => {
        await updateFeedbackSource(source.id, {
            name: nameInput.value.trim(),
            description: descriptionInput.value.trim() || null
        });
    });

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";
    cancelButton.className = "source-action-button";

    cancelButton.addEventListener("click", loadFeedbackSources);

    card.append(nameInput, descriptionInput, saveButton, cancelButton);
}


async function createFeedbackSource(name, description, button) {
    hideMessage(sourcesMessage);

    if (!name.trim()) {
        showMessage(
            sourcesMessage,
            "Source name is required.",
            "error"
        );
        return;
    }

    button.disabled = true;
    try {
        const response = await fetch(
            `${API_BASE_URL}/settings/sources`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: name.trim(),
                    description: description.trim() || null
                })
            }
        );

        await handleApiResponse(response);

        showMessage(
            sourcesMessage,
            "Feedback source created successfully.",
            "success"
        );

        await loadFeedbackSources();

    } catch (error) {
        showMessage(sourcesMessage, error.message, "error");

    } finally {
        button.disabled = false;
    }
}


async function updateFeedbackSource(sourceId, payload) {
    hideMessage(sourcesMessage);

    try {
        const response = await fetch(
            `${API_BASE_URL}/settings/sources/${sourceId}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        await handleApiResponse(response);

        showMessage(
            sourcesMessage,
            "Feedback source updated successfully.",
            "success"
        );

        await loadFeedbackSources();

    } catch (error) {
        showMessage(sourcesMessage, error.message, "error");
    }
}


async function deleteFeedbackSource(sourceId) {
    hideMessage(sourcesMessage);

    try {
        const response = await fetch(
            `${API_BASE_URL}/settings/sources/${sourceId}`,
            {
                method: "DELETE"
            }
        );

        await handleApiResponse(response);

        showMessage(
            sourcesMessage,
            "Feedback source deleted successfully.",
            "success"
        );

        await loadFeedbackSources();

    } catch (error) {
        showMessage(sourcesMessage, error.message, "error");
    }
}


// =========================================
// PREFERENCES
// =========================================

function setupPreferences() {
    if (!preferencesForm) return;

    const savedPreferences = JSON.parse(
        localStorage.getItem("feedbacklens_preferences") || "{}"
    );

    if (emailNotifications) {
        emailNotifications.checked =
            savedPreferences.emailNotifications ?? false;
    }

    if (analysisAlerts) {
        analysisAlerts.checked =
            savedPreferences.analysisAlerts ?? true;
    }

    if (languagePreference) {
        languagePreference.value =
            savedPreferences.language || "en";
    }

    preferencesForm.addEventListener("submit", event => {
        event.preventDefault();

        const preferences = {
            emailNotifications: emailNotifications?.checked ?? false,
            analysisAlerts: analysisAlerts?.checked ?? true,
            language: languagePreference?.value || "en"
        };

        localStorage.setItem(
            "feedbacklens_preferences",
            JSON.stringify(preferences)
        );

        const message = document.getElementById("preferencesMessage");

        showMessage(
            message,
            "Your preferences have been saved in this browser.",
            "success"
        );
    });
}