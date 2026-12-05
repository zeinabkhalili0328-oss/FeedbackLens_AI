"use strict";

// ==========================================
// BUSINESS INFORMATION
// ==========================================

const BUSINESS_API_URL = "http://127.0.0.1:8000/api";
const CURRENT_BUSINESS_ID = 1;

async function loadBusinessInformation() {
    const businessNameElements = [
        document.getElementById("businessName"),
        document.getElementById("businessAccountName")
    ].filter(Boolean);

    // Show loading state
    businessNameElements.forEach(function (element) {
        element.textContent = "Loading...";
    });

    try {
        const response = await fetch(
            BUSINESS_API_URL + "/settings/business/" + CURRENT_BUSINESS_ID,
            {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                }
            }
        );

        if (!response.ok) {
            throw new Error(
                "Business information request failed: " +
                response.status
            );
        }

        const business = await response.json();

        const name = business.name || business.business_name;

        if (!name) {
            throw new Error("Business name was not found.");
        }

        businessNameElements.forEach(function (element) {
            element.textContent = name;
        });

        return business;

    } catch (error) {
        console.error("Business information error:", error);

        businessNameElements.forEach(function (element) {
            element.textContent = "Business unavailable";
        });

        return null;
    }
}

// Load business information when the page is ready
document.addEventListener("DOMContentLoaded", function () {
    loadBusinessInformation();
});