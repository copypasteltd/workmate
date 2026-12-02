set -u
result=0
for spec in type-backend-v2 type-desktop-v2 desktop-v2; do
 node analysis/development-223/run-check.mjs analysis/development-223/$spec.json || result=1
done
if [ "$result" -ne 0 ]; then exit "$result"; fi
node analysis/development-223/run-native-v2.mjs || exit $?
node analysis/development-223/build-all-v1.mjs
