# Raccourcis (Linux / macOS / WSL). Sous Windows PowerShell : .\start.ps1
.PHONY: up down reset logs ps test frontend-test generate
up:        ; ./start.sh
down:      ; cd infrastructure && docker compose down
reset:     ; ./start.sh --reset
logs:      ; cd infrastructure && docker compose logs -f --tail=100
ps:        ; cd infrastructure && docker compose ps
frontend-test: ; cd frontend && npm ci && npm run lint && npm test && npm run smoke && npm run build
generate:  ; python3 infrastructure/keycloak/build_realm.py && python3 infrastructure/scripts/generate-prod-compose.py && python3 infrastructure/kubernetes/generate.py
test: frontend-test
	python3 infrastructure/scripts/check-migrations.py
