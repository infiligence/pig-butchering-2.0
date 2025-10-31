.PHONY: install dev build test demo clean db-setup db-seed docker-up docker-down help

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	@echo "📦 Installing dependencies..."
	pnpm install

build: ## Build all packages and services
	@echo "🔨 Building all packages..."
	pnpm build

dev: ## Start all services in development mode
	@echo "🚀 Starting services in dev mode..."
	pnpm dev

test: ## Run all tests
	@echo "🧪 Running tests..."
	pnpm test

db-setup: ## Setup database (migrate + seed)
	@echo "🗄️  Setting up database..."
	cd prisma && pnpm db:migrate
	cd prisma && pnpm db:seed

db-seed: ## Seed database with demo data
	@echo "🌱 Seeding database..."
	cd prisma && pnpm db:seed

demo: ## Run the attack simulation demo
	@echo "🎯 Running attack simulation..."
	pnpm demo

docker-up: ## Start all services with Docker Compose
	@echo "🐳 Starting Docker containers..."
	docker compose up -d
	@echo "⏳ Waiting for services to be healthy..."
	@sleep 5
	@echo "✅ Services started! Run 'make demo' to test."

docker-down: ## Stop all Docker containers
	@echo "🛑 Stopping Docker containers..."
	docker compose down

docker-logs: ## Show Docker logs
	docker compose logs -f

clean: ## Clean build artifacts
	@echo "🧹 Cleaning..."
	pnpm clean
	rm -rf node_modules
	find . -name "node_modules" -type d -prune -exec rm -rf {} +
	find . -name "dist" -type d -prune -exec rm -rf {} +

.DEFAULT_GOAL := help

