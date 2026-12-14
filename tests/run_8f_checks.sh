#!/bin/sh
# 8f: όλοι οι έλεγχοι ενσωμάτωσης με τη σειρά. Εκτέλεση από τη ρίζα του repository:  sh tests/run_8f_checks.sh
# Απαιτεί Node 18+, python3 με playwright και google-chrome (μόνο για το e2e). Δεν γράφει τίποτα στο repository.
set -u
cd "$(dirname "$0")/.."
echo "== 1. Μονάδες ενσωμάτωσης (node tests/eightf_unit.js)"
node tests/eightf_unit.js || exit 1
echo; echo "== 2. Στατικός έλεγχος passages/macros/συνδέσμων/build (python3 tests/cognitive_static.py)"
python3 -I tests/cognitive_static.py || exit 1
echo; echo "== 3. Δοκιμές του ίδιου του σταθμού (experiments/tabula/run_all.sh)"
sh experiments/tabula/run_all.sh | grep -E "^(test_|ΟΛΑ|Όλα)|✗" || exit 1
echo; echo "== 4. Σταθμός μέσα στο παιχνίδι: διαδρομή, save/load, παλιά saves, πλοήγηση, κινητό (python3 tests/eightf_e2e.py)"
python3 -I tests/eightf_e2e.py
