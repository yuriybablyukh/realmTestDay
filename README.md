# Markdoc Site Generator

A Realm competitor that takes a directory of Markdown files and renders them as a website with live editing capabilities.

## Features

- 🚀 **Fast Rendering**: Built with Vite and React for instant hot reload
- 📝 **Markdoc Support**: Full support for Markdoc syntax and features
- 🔄 **Live Editing**: Automatic page refresh when markdown files change
- 📄 **Individual Pages**: Each markdown file gets its own route
- 🎨 **Modern UI**: Clean, responsive design
- 🔧 **TypeScript**: Fully typed codebase

## Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0

## Installation

```bash
pnpm install
```

## Usage

### Start Development Server

```bash
# Start both frontend and backend
pnpm dev

# Or start them separately
pnpm dev:server  # Backend only
pnpm dev:client  # Frontend only
```

### Specify Markdown Directory

You can specify the directory containing markdown files in three ways:

1. **CLI Argument** (recommended):

   ```bash
   pnpm dev:server -- --dir /path/to/markdown/files
   ```

2. **Environment Variable**:

   ```bash
   MARKDOWN_DIR=/path/to/markdown/files pnpm dev:server
   ```

3. **Default**: If not specified, it will use `./testData` as the default directory

The frontend will be available at `http://localhost:5173` (Vite default).
The backend will be available at `http://localhost:3000`.

## Project Structure

```
.
├── apps/
│   ├── client/     # React + Vite frontend
│   └── server/     # NestJS backend
├── package.json    # Root workspace configuration
└── README.md
```

## Development

### Backend (NestJS)

- File watching with chokidar
- WebSocket server for live updates
- REST API for serving markdown content

### Frontend (React + Vite)

- React Router for page navigation
- Markdoc React components for rendering
- WebSocket client for live updates

## Architecture

### Backend (NestJS)

- **Config Module**: Handles directory path configuration (CLI args, env vars, defaults)
- **Markdoc Service**: Parses markdown files using Markdoc
- **File Watcher Service**: Monitors markdown files for changes using chokidar
- **WebSocket Gateway**: Broadcasts file change events to connected clients
- **Content Module**: Provides REST API endpoints for file listings and content

### Frontend (React + Vite)

- **Layout Component**: Sidebar navigation and main content area
- **Markdown Renderer**: Renders markdown content with Markdoc and react-markdown
- **WebSocket Hook**: Listens for file changes and triggers page refresh
- **Routing**: Each markdown file gets its own route (`/page/:path`)

## API Endpoints

- `GET /api/content/files` - List all markdown files
- `GET /api/content/file/:path` - Get content of a specific file
- WebSocket: `ws://localhost:3000` - Receive file change notifications

## Technologies Used

- **Backend**: NestJS, TypeScript, Markdoc, Chokidar, Socket.IO
- **Frontend**: React, TypeScript, Vite, React Router, React Markdown, Socket.IO Client
- **Package Manager**: pnpm (with workspaces)

## Troubleshooting

### Port Already in Use

If port 3000 or 5173 is already in use, you can:

- Change the backend port in `apps/server/src/main.ts`
- Change the frontend port in `apps/client/vite.config.ts`

### File Watching Not Working

Ensure the markdown directory path is correct and the files are readable. Check the server console for file watching initialization messages.

### WebSocket Connection Issues

Make sure the backend is running and accessible. Check browser console for WebSocket connection errors.

## License

MIT
