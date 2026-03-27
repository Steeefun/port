#!/bin/bash
set -e

TOKEN=$GITHUB_TOKEN
BASE="https://raw.githubusercontent.com/Steefun/resume/main"
OUT="src/lib/vendored"

mkdir -p $OUT

curl -H "Authorization: token $GITHUB_TOKEN" \
     -H "Accept: application/vnd.github.raw+json" \
  "https://api.github.com/repos/Steeefun/resume/contents/software/softwareResume.yaml" \
  -o "$OUT/resume.yaml"

echo "Done fetching dependencies"
