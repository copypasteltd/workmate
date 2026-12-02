set -eu
node analysis/development-220/run-check.mjs analysis/development-220/type-backend-v3.json
node analysis/development-220/run-check.mjs analysis/development-220/type-admin-v3.json
node analysis/development-220/run-check.mjs analysis/development-220/admin-v3.json
node analysis/development-220/run-native-v2.mjs
node analysis/development-220/build-all-v1.mjs
