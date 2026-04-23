// ==UserScript==
// @name         Beatport Duplicate Track Filter (Definitive Edition v11.0 - Whitelist & Skip)
// @namespace    http://tampermonkey.net/
// @version      11.0
// @description  Uses Whitelist tracking to isolate the main list, dim duplicates, and read IDs to auto-skip them.
// @author       Gemini
// @match        *://*.beatport.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const DIM_OPACITY = "0.15";

    const style = document.createElement('style');
    style.innerHTML = `
        [data-gemini-duplicate="true"] {
            opacity: ${DIM_OPACITY} !important;
        }
    `;
    document.head.appendChild(style);

    const trackRegistry = new Map();
    // We will store the IDs of all dimmed duplicate tracks here so the Bouncer knows what to look for
    const duplicateIds = new Set();

    function processTracks() {
        // STRICT WHITELIST: We only look inside the actual track list table rows
        const rows = document.querySelectorAll('div[data-testid="tracks-table-row"]');

        rows.forEach(row => {
            // Find the title link specifically inside this row
            const titleLink = row.querySelector('.title a[href*="/track/"]');
            if (!titleLink) return;

            const text = titleLink.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
            if (!text) return;

            const urlMatch = titleLink.href.match(/\/track\/[^\/]+\/(\d+)/);
            if (!urlMatch) return;

            const trackId = urlMatch[1];

            // Core Logic: First appearance is saved. Subsequent identical names get dimmed and their IDs stored.
            if (trackRegistry.has(text)) {
                if (trackRegistry.get(text) !== trackId) {
                    row.setAttribute('data-gemini-duplicate', 'true');
                    duplicateIds.add(trackId); // Add this specific ID to the Bouncer's blacklist
                } else {
                    row.removeAttribute('data-gemini-duplicate');
                }
            } else {
                trackRegistry.set(text, trackId);
                row.removeAttribute('data-gemini-duplicate');
            }
        });
    }

    function checkAndSkipDupe() {
        // 1. Look at the Global Player to see what track is CURRENTLY playing
        const currentlyPlayingLink = document.querySelector('div[class*="Player-style"] a[href*="/track/"]');

        if (currentlyPlayingLink) {
            const urlMatch = currentlyPlayingLink.href.match(/\/track\/[^\/]+\/(\d+)/);
            if (urlMatch) {
                const currentTrackId = urlMatch[1];

                // 2. Ask the Bouncer: Is this ID on our list of dimmed duplicates?
                if (duplicateIds.has(currentTrackId)) {
                    console.log(`Gemini Auto-Skip: Track ID ${currentTrackId} is a duplicate. Skipping...`);

                    // 3. Find and click the specific Global "Next" SVG
                    const nextSvg = document.querySelector('svg[data-testid="icon-track-next"]');
                    if (nextSvg) {
                        const nextBtn = nextSvg.closest('button');
                        if (nextBtn) {
                            nextBtn.click();
                        }
                    }
                }
            }
        }
    }

    setInterval(processTracks, 500);
    setInterval(checkAndSkipDupe, 500);

})();