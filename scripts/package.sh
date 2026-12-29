#!/usr/bin/env bash
set -euo pipefail
APP_ID=searchlocation_nc_app
ROOT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
VERSION=$(sed -n 's:.*<version>\(.*\)</version>.*:\1:p' "$ROOT/appinfo/info.xml")
STAGING=$(mktemp -d)
trap 'rm -rf "$STAGING"' EXIT
mkdir -p "$STAGING/$APP_ID" "$ROOT/dist"
tar -cf - \
    --exclude='./.git' --exclude='./node_modules' --exclude='./dist' \
    --exclude='./screenshots' --exclude='./package' --exclude='./tests' --exclude='./.phpunit.cache' \
    --exclude='*.map' -C "$ROOT" . | tar -xf - -C "$STAGING/$APP_ID"
tar --format=gnu --sort=name --owner=0 --group=0 --numeric-owner \
    -czf "$ROOT/dist/$APP_ID-$VERSION.tar.gz" -C "$STAGING" "$APP_ID"
chmod 600 "$ROOT/dist/$APP_ID-$VERSION.tar.gz"
printf '%s\n' "$ROOT/dist/$APP_ID-$VERSION.tar.gz"
