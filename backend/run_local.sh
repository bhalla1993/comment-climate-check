#!/usr/bin/env bash
set -euo pipefail

export ENVIRONMENT=${ENVIRONMENT:-dev}
export RELEASE_VERSION=${RELEASE_VERSION:-backend-1.0.0}

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

