#!/bin/sh
# Εκτέλεση όλων των ελέγχων του DEV-09. Απαιτεί Node 18+. Δεν αγγίζει κανένα αρχείο του project.
set -e
cd "$(dirname "$0")"
for t in tests/test_geometry.js tests/test_prediction_design.js tests/test_session.js tests/test_feedback.js tests/test_hints_teacher.js tests/test_bridge_contract.js; do
  node "$t"
  echo
done
echo "Όλα τα tests πέρασαν."
