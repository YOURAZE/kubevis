#!/bin/bash
set -euo pipefail

TAG=${1:-kubevis-frontend:latest}
docker build -f Dockerfile.frontend -t "$TAG" ./
