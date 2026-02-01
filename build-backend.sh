#!/bin/bash
set -euo pipefail

TAG=${1:-kubevis-backend:latest}
docker build -f Dockerfile.backend -t "$TAG" ./
