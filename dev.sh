#!/usr/bin/env bash
# Arranca API (3000), app del paciente (8100) y web de la clínica (4200) en local.
set -euo pipefail
cd "$(dirname "$0")"
trap 'kill 0' EXIT
npm --prefix api run start:dev &
npm --prefix patient-app start &
npm --prefix clinic-web start &
wait
