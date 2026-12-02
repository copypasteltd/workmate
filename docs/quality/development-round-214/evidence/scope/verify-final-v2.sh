set -eu
node analysis/development-214/run-check.mjs analysis/development-214/type-backend-v2.json
node analysis/development-214/run-check.mjs analysis/development-214/type-admin-v2.json
node analysis/development-214/run-check.mjs analysis/development-214/admin-v2.json
node analysis/development-214/run-native-v2.mjs
node analysis/development-214/build-all-v1.mjs
