#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
#  B.L.I.S.S. — Docker Hub publish script
#  Bumps the version, builds a multi-arch image, and pushes
#  both the versioned tag and :latest to Docker Hub.
#
#  Usage:
#    ./publish.sh               # auto-increments patch (1.0.0 → 1.0.1)
#    ./publish.sh 1.2.0         # explicit version, both platforms
#    ./publish.sh 1.2.0 amd64   # explicit version, amd64 only (faster)
# ─────────────────────────────────────────────────────────────

set -euo pipefail

IMAGE="belmontlabs/belmont-labs-iss"
PACKAGE_JSON="package.json"
PLATFORMS="linux/amd64,linux/arm64"

# ── Resolve version ───────────────────────────────────────────
if [[ $# -ge 1 ]]; then
    NEW_VERSION="$1"
else
    CURRENT=$(grep '"version"' "$PACKAGE_JSON" | head -1 | sed 's/.*"\([0-9]*\.[0-9]*\.[0-9]*\)".*/\1/')
    MAJOR=$(echo "$CURRENT" | cut -d. -f1)
    MINOR=$(echo "$CURRENT" | cut -d. -f2)
    PATCH=$(echo "$CURRENT" | cut -d. -f3)
    NEW_VERSION="$MAJOR.$MINOR.$((PATCH + 1))"
fi

# Shorthand: ./publish.sh 1.2.0 amd64  →  skip arm64 emulation
if [[ "${2:-}" == "amd64" ]]; then
    PLATFORMS="linux/amd64"
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  B.L.I.S.S. publish  →  ${IMAGE}:${NEW_VERSION}"
echo "  Platforms: ${PLATFORMS}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Update package.json ───────────────────────────────────────
echo "▸ Updating package.json to $NEW_VERSION"
sed -i "s/\"version\": \"[^\"]*\"/\"version\": \"$NEW_VERSION\"/" "$PACKAGE_JSON"

# ── Ensure buildx builder exists ─────────────────────────────
if ! docker buildx inspect bliss-builder &>/dev/null; then
    echo "▸ Creating buildx builder (bliss-builder)"
    docker buildx create --name bliss-builder --use
else
    echo "▸ Using existing buildx builder (bliss-builder)"
    docker buildx use bliss-builder
fi

# ── Build & push ──────────────────────────────────────────────
echo "▸ Building and pushing"
[[ "$PLATFORMS" == *"arm64"* ]] && echo "  (arm64 runs under QEMU emulation — expect 5-10 min)"

docker buildx build \
    --platform "${PLATFORMS}" \
    --provenance=false \
    --tag "${IMAGE}:${NEW_VERSION}" \
    --tag "${IMAGE}:latest" \
    --push \
    .

echo ""
echo "✓ Done!"
echo "  ${IMAGE}:${NEW_VERSION}"
echo "  ${IMAGE}:latest"
