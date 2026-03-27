#!/usr/bin/env bash
set -euo pipefail

REGISTRY_HOST="crpi-txmb5n748iumrp6b.cn-beijing.personal.cr.aliyuncs.com"
REGISTRY_USERNAME="aliyun6668290106"
NAMESPACE="iot_pt"
BACKEND_REPOSITORY="iot-backend"
FRONTEND_REPOSITORY="iot-frontend"
VERSION=""
NO_CACHE="false"
APT_MIRROR="mirrors.aliyun.com"
PIP_INDEX_URL="https://mirrors.aliyun.com/pypi/simple"
PIP_TRUSTED_HOST="mirrors.aliyun.com"
NPM_REGISTRY="https://registry.npmmirror.com/"
REGISTRY_PASSWORD="${ALIYUN_REGISTRY_PASSWORD:-}"

usage() {
  echo "Usage: $0 [options]"
  echo "  --username <value>             Registry username"
  echo "  --password <value>             Registry password"
  echo "  --registry <value>             Registry host"
  echo "  --namespace <value>            Registry namespace"
  echo "  --backend-repository <value>   Backend repository name"
  echo "  --frontend-repository <value>  Frontend repository name"
  echo "  --version <value>              Image version tag"
  echo "  --no-cache                     Build without Docker cache"
  echo "  --apt-mirror <value>           APT mirror host"
  echo "  --pip-index-url <value>        Pip index URL"
  echo "  --pip-trusted-host <value>     Pip trusted host"
  echo "  --npm-registry <value>         NPM registry URL"
  echo ""
  echo "Example:"
  echo "  ALIYUN_REGISTRY_PASSWORD='your-password' $0 --version v1.0.0"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --username)
      REGISTRY_USERNAME="$2"
      shift 2
      ;;
    --password)
      REGISTRY_PASSWORD="$2"
      shift 2
      ;;
    --registry)
      REGISTRY_HOST="$2"
      shift 2
      ;;
    --namespace)
      NAMESPACE="$2"
      shift 2
      ;;
    --backend-repository)
      BACKEND_REPOSITORY="$2"
      shift 2
      ;;
    --frontend-repository)
      FRONTEND_REPOSITORY="$2"
      shift 2
      ;;
    --version)
      VERSION="$2"
      shift 2
      ;;
    --no-cache)
      NO_CACHE="true"
      shift
      ;;
    --apt-mirror)
      APT_MIRROR="$2"
      shift 2
      ;;
    --pip-index-url)
      PIP_INDEX_URL="$2"
      shift 2
      ;;
    --pip-trusted-host)
      PIP_TRUSTED_HOST="$2"
      shift 2
      ;;
    --npm-registry)
      NPM_REGISTRY="$2"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "$PROJECT_ROOT"

if [[ -z "$VERSION" ]]; then
  if git rev-parse --short HEAD >/dev/null 2>&1; then
    VERSION="$(git rev-parse --short HEAD)"
  else
    VERSION="latest"
  fi
fi

if [[ -z "$REGISTRY_PASSWORD" ]]; then
  read -r -s -p "Registry password: " REGISTRY_PASSWORD
  echo
fi

BACKEND_LOCAL="iot-backend:${VERSION}"
FRONTEND_LOCAL="iot-frontend:${VERSION}"
BACKEND_REMOTE="${REGISTRY_HOST}/${NAMESPACE}/${BACKEND_REPOSITORY}:${VERSION}"
FRONTEND_REMOTE="${REGISTRY_HOST}/${NAMESPACE}/${FRONTEND_REPOSITORY}:${VERSION}"
BACKEND_LATEST_REMOTE="${REGISTRY_HOST}/${NAMESPACE}/${BACKEND_REPOSITORY}:latest"
FRONTEND_LATEST_REMOTE="${REGISTRY_HOST}/${NAMESPACE}/${FRONTEND_REPOSITORY}:latest"

BUILD_ARGS=()
if [[ "$NO_CACHE" == "true" ]]; then
  BUILD_ARGS+=(--no-cache)
fi

BUILD_ARGS_BACKEND=(
  "${BUILD_ARGS[@]}"
  --build-arg "APT_MIRROR=${APT_MIRROR}"
  --build-arg "PIP_INDEX_URL=${PIP_INDEX_URL}"
  --build-arg "PIP_TRUSTED_HOST=${PIP_TRUSTED_HOST}"
)

BUILD_ARGS_FRONTEND=(
  "${BUILD_ARGS[@]}"
  --build-arg "NPM_REGISTRY=${NPM_REGISTRY}"
)

echo "[0/7] Logging in to ${REGISTRY_HOST}"
printf '%s' "$REGISTRY_PASSWORD" | docker login --username="$REGISTRY_USERNAME" --password-stdin "$REGISTRY_HOST"

echo "[1/7] Building backend image: ${BACKEND_LOCAL}"
docker build "${BUILD_ARGS_BACKEND[@]}" -f backend/Dockerfile -t "$BACKEND_LOCAL" backend

echo "[2/7] Building frontend image: ${FRONTEND_LOCAL}"
docker build "${BUILD_ARGS_FRONTEND[@]}" -f frontend/Dockerfile -t "$FRONTEND_LOCAL" frontend

echo "[3/7] Tagging backend image"
docker tag "$BACKEND_LOCAL" "$BACKEND_REMOTE"
docker tag "$BACKEND_LOCAL" "$BACKEND_LATEST_REMOTE"

echo "[4/7] Tagging frontend image"
docker tag "$FRONTEND_LOCAL" "$FRONTEND_REMOTE"
docker tag "$FRONTEND_LOCAL" "$FRONTEND_LATEST_REMOTE"

echo "[5/7] Pushing backend image"
docker push "$BACKEND_REMOTE"
docker push "$BACKEND_LATEST_REMOTE"

echo "[6/7] Pushing frontend image"
docker push "$FRONTEND_REMOTE"
docker push "$FRONTEND_LATEST_REMOTE"

echo "Done."
echo "Backend:  $BACKEND_REMOTE"
echo "Frontend: $FRONTEND_REMOTE"
