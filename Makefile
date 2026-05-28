.PHONY: all dev build clean frontend backend

# Output binary name
BINARY=fileserver

# Frontend directory
FRONTEND_DIR=web

# Go source directory
GO_SRC=cmd/server/main.go

all: build

## dev: Start frontend dev server (with API proxy)
dev:
	cd $(FRONTEND_DIR) && npm run dev

## frontend: Install deps and build frontend
frontend:
	cd $(FRONTEND_DIR) && npm install && npm run build

## backend: Build Go binary (requires frontend to be built first)
backend:
	go build -o $(BINARY) $(GO_SRC)

## build: Full build pipeline (frontend + backend)
build: frontend backend
	@echo "Build complete: ./$(BINARY)"

## run: Build and run the server
run: build
	./$(BINARY)

## run-auth: Build and run with basic auth enabled
run-auth: build
	./$(BINARY) -auth -user admin -pass admin

## clean: Remove build artifacts
clean:
	rm -f $(BINARY)
	rm -rf $(FRONTEND_DIR)/dist
	rm -rf $(FRONTEND_DIR)/node_modules

## tidy: Run go mod tidy
tidy:
	go mod tidy

## go-deps: Download Go dependencies
go-deps:
	go mod download
