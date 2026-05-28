# fileserver

A self-hosted file management server with a modern web UI, built with Go (Gin) and React (Ant Design).

Supports file uploading, downloading, browsing directories, deleting files/folders, and inline preview of Markdown and text files. Single binary deployment — frontend assets are embedded via `go:embed`.

## Features

- **File Browser** — Navigate directories with breadcrumb path navigation
- **File Upload** — Multi-file upload with progress indication
- **File Download** — Direct download for any file
- **File Delete** — Delete files and directories (recursively)
- **Markdown Preview** — Rendered Markdown with GFM support and syntax highlighting
- **Text Preview** — Inline preview for 50+ text file types (source code, config files, etc.)
- **Dark Mode** — Toggle between light and dark themes
- **Basic Auth** — Optional HTTP Basic Authentication for write operations
- **Single Binary** — Frontend embedded in Go binary, no separate static file server needed
- **Configurable Title** — Customize the site title via command-line flag

## Quick Start

### Prerequisites

- Go 1.26+
- Node.js 18+ (for frontend build only)

### Build & Run

```bash
# Full build (frontend + backend)
make build

# Run the server
./fileserver
```

The server starts on `http://localhost:8080` with file storage in `./uploads`.

### Development

Frontend dev server with API proxy to Go backend:

```bash
# Terminal 1: Start Go backend
go run cmd/server/main.go

# Terminal 2: Start frontend dev server (hot reload)
make dev
```

The frontend dev server runs on `http://localhost:5173` and proxies `/api` requests to the Go backend on port 8080.

## Usage

```bash
./fileserver [flags]
```

| Flag     | Default         | Description                        |
| -------- | --------------- | ---------------------------------- |
| `-addr`  | `:8080`         | Listen address                     |
| `-dir`   | `./uploads`     | File storage directory             |
| `-auth`  | `false`         | Enable Basic Auth                  |
| `-user`  | `admin`         | Basic Auth username                |
| `-pass`  | `admin`         | Basic Auth password                |
| `-title` | `File Server`   | Site title displayed in header     |

### Examples

```bash
# Default: serve on :8080, store files in ./uploads
./fileserver

# Custom port and storage path
./fileserver -addr :9090 -dir /data/files

# With authentication (required for upload/delete)
./fileserver -auth -user admin -pass s3cret

# Custom title
./fileserver -title "My File Server"
```

## API

All API endpoints are under `/api/v1`.

| Method   | Path           | Auth     | Description                            |
| -------- | -------------- | -------- | -------------------------------------- |
| `GET`    | `/files`       | No       | List files in a directory (`?path=/`)  |
| `GET`    | `/download`    | No       | Download a file (`?path=/foo.txt`)     |
| `GET`    | `/markdown`    | No       | Get text/markdown file content          |
| `GET`    | `/config`      | No       | Get site config (title)                |
| `POST`   | `/upload`      | **Yes**  | Upload files (`?path=/`, multipart)    |
| `DELETE` | `/files`       | **Yes**  | Delete a file or directory (`?path=`)  |

When `-auth` is enabled, upload and delete endpoints require HTTP Basic Authentication.

### Response Examples

List files:

```json
{
  "data": [
    {
      "name": "documents",
      "type": "directory",
      "size": 0,
      "modifiedAt": "2025-05-28T10:00:00Z",
      "isMarkdown": false,
      "isText": false
    },
    {
      "name": "readme.md",
      "type": "file",
      "size": 2048,
      "modifiedAt": "2025-05-28T12:00:00Z",
      "isMarkdown": true,
      "isText": true
    }
  ]
}
```

## Project Structure

```
fileserver/
├── cmd/server/main.go       # Entry point, CLI flags
├── internal/
│   ├── handler/file.go      # File operations (list, upload, download, delete, markdown)
│   ├── middleware/auth.go    # Basic Auth middleware
│   └── server/server.go     # Gin router, static file serving, route setup
├── web/
│   ├── embed.go             # go:embed directives for dist/
│   ├── src/
│   │   ├── App.tsx          # Main app layout, state management
│   │   ├── api/client.ts    # API client functions
│   │   └── components/      # React components
│   ├── vite.config.ts       # Vite config with API proxy
│   └── package.json         # Frontend dependencies
├── Makefile                 # Build automation
└── go.mod
```

## Make Targets

| Target      | Description                                |
| ----------- | ------------------------------------------ |
| `make build`   | Full build (frontend + backend)         |
| `make frontend`| Install deps and build frontend         |
| `make backend` | Build Go binary                         |
| `make run`     | Build and run the server                |
| `make run-auth`| Build and run with auth enabled         |
| `make dev`     | Start frontend dev server               |
| `make clean`   | Remove build artifacts                  |
| `make tidy`    | Run `go mod tidy`                       |

## Tech Stack

**Backend:** Go, Gin, go:embed

**Frontend:** React 19, Ant Design 5, Vite, TypeScript, react-markdown, react-syntax-highlighter

## License

MIT
