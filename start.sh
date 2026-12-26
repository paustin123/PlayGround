#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
DIST_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
RUNNER_TEMP="${RUNNER_TEMP:-/home/runner/work/_temp}"

run() { /usr/bin/time -p "$@"; }

time { cd "$PROJECT_DIR"; }
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo "Invalid PORT: $PORT" >&2; exit 1; }
[[ -f "$PROJECT_DIR/src/index.html" ]] || { echo "Missing src/index.html" >&2; exit 1; }

# This game is a dependency-free static project; install declared npm dependencies if added later.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  run npm install --prefix "$PROJECT_DIR" --no-audit --no-fund
else
  echo 'No package.json: static project has no local dependencies to install.'
fi

# Build the deployable static directory without putting generated files outside the project.
run mkdir -p "$DIST_DIR"
run cp -a "$PROJECT_DIR/src/." "$DIST_DIR/"

# Publish the deployment descriptor as worker metadata, not as project build output.
run mkdir -p "$RUNNER_TEMP/omgithub-web"
run python3 -c 'import json,os,sys; json.dump({"project":os.path.realpath(sys.argv[1]),"directory":os.path.realpath(sys.argv[2])},open(sys.argv[3],"w"),indent=2); print()' \
  "$PROJECT_DIR" "$DIST_DIR" "$RUNNER_TEMP/omgithub-web/deployment-output.json"

# Keep the server in the foreground so the controller can supervise its lifecycle.
run python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$DIST_DIR"
