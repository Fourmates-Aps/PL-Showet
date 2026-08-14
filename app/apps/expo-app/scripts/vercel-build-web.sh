set -euo pipefail

BUILD_ID="${VERCEL_GIT_COMMIT_SHA:-$(date +%s)}"

EXPO_PUBLIC_BUILD_ID="$BUILD_ID" expo export -p web

printf '{"build":"%s"}\n' "$BUILD_ID" > dist/version.json
