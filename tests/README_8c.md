# Σημείωση 8d

Τρέξε από τη ρίζα `node tests/testimonium_8d_unit.js`, `node tests/architectura_8c2_unit.js` και `node tests/audio_8c2_unit.js`. Τα προγενέστερα scripts είναι ιστορικά snapshots, όχι release gate της 8d. Οι έλεγχοι χρησιμοποιούν DOM/media doubles, όχι πραγματικό SugarCube UI. Δες το README.md για τα χειροκίνητα playtests.

# 8c regression tests

Run from the root with Node.js:

- `node tests/architectura_unit.js` (74 checks: state, Medici auto-record, four activities, folder tabs, delayed award, Codex state; DOM doubles, not visual).
- `node tests/audio_first_interaction.js`, `node tests/audio_retry_unit.js`, `node tests/audio_unit.js`, `node tests/birth_unit.js`, `node tests/identity_unit.js`. These use simulated media or DOM, not browser rendering.

The other scripts are retained as historical regression references; `discovery_unit.js`, `instruments_unit.js`, `motion_unit.js`, `prism_unit.js`, `playthrough.js` and some static tests encode earlier UI/award/route assumptions and are not claimed to pass on 8c. The new targeted test supersedes those changed assumptions.

Chromium launch succeeded but navigation to the local game was rejected with ERR_BLOCKED_BY_ADMINISTRATOR. Full browser, real audio and mobile testing remain pending. Start a new game instead of using an 8b save.
