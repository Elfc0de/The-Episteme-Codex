# Δοκιμές 8f

- `sh tests/run_8f_checks.sh`: τρέχει με τη σειρά `eightf_unit.js` (Node, πραγματικά modules), `cognitive_static.py`, τις δοκιμές του Astra (`experiments/tabula/run_all.sh`) και `eightf_e2e.py` (Chromium μέσω Playwright, `F8_SAVES=<φάκελος με realsave_raw.save>` προαιρετικά για το πραγματικό save).
- `tests/8f_test_log.txt`: έξοδος της τελευταίας εκτέλεσης πριν την παράδοση.
- Τα **ιστορικά** tests (`architectura_*`, `testimonium_8d*`, `discovery_unit`, `audio_unit`, `instruments_unit`, `motion_unit`, `prism_unit`, `playthrough.js`, και τα Python `atlas_smoke`, `library_smoke`, `radiant_static`, `visual_8d*_fixture`) αποτυγχάνουν ήδη στο 8e.2 (τα harness δεν φορτώνουν το `56_eight_e.js` ή δεν εκκινούν Chromium). Στο 8f αποτυγχάνουν για τον ίδιο λόγο. Τα έξι που διαβάζουν τη μονάδα του παλιού πίνακα δείχνουν πλέον στο `legacy/8e2_medici/45_medici.js`.
