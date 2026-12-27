/*
 * Explore — Old address of the AI Guide
 * What it does: Brings people from ai.html to the same tab in World Atlas & AI, so old links and bookmarks keep working.
 * Branch: main
 * Connects to: ./ai.html, ../atlas/atlas.html
 */
location.replace('./atlas.html' + location.search + (location.hash || '#layers'));
