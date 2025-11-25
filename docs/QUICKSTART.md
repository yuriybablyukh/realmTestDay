# Quick Start Guide

Get up and running with the Markdoc Site Generator in minutes!

## Prerequisites

Make sure you have installed:

- **Node.js** >= 18.0.0
- **pnpm** >= 8.0.0

To install pnpm if you don't have it:

```bash
npm install -g pnpm
```

## Installation

1. **Clone or navigate to the project directory**

2. **Install dependencies**:

   ```bash
   pnpm install
   ```

   This will install all dependencies for both the frontend and backend.

## Running the Application

### Option 1: Run Everything Together

Start both the backend and frontend in parallel:

```bash
pnpm dev
```

### Option 2: Run Separately

Start the backend (NestJS server):

```bash
pnpm dev:server
```

In another terminal, start the frontend (React + Vite):

```bash
pnpm dev:client
```

## Specifying Your Markdown Directory

The app needs to know where your markdown files are located. You have three options:

### 1. CLI Argument (Recommended for Development)

```bash
pnpm dev:server -- --dir ./path/to/your/markdown/files
```

Example:

```bash
pnpm dev:server -- --dir ./docs
```

### 2. Environment Variable

```bash
# Windows (PowerShell)
$env:MARKDOWN_DIR="./docs"; pnpm dev:server

# Windows (CMD)
set MARKDOWN_DIR=./docs && pnpm dev:server

# Linux/Mac
MARKDOWN_DIR=./docs pnpm dev:server
```

### 3. Default Directory

If you don't specify a directory, it will use `./testData` as the default.

## Access the Application

Once running:

- **Frontend**: Open http://localhost:5173 in your browser
- **Backend API**: Available at http://localhost:3000

## Testing Live Editing

1. Make sure both server and client are running
2. Open http://localhost:5173 in your browser
3. Edit any markdown file in your watched directory
4. Save the file
5. The browser should automatically refresh and show your changes!

## Project Structure

Your markdown files should be in a structure like:

```
your-markdown-dir/
├── index.md          # Homepage (optional)
├── getting-started.md
├── api-reference.md
└── guides/
    ├── guide-1.md
    └── guide-2.md
```

Each `.md` or `.markdown` file will automatically become a page in your site.

## Troubleshooting

### Port Already in Use

If you see an error about ports being in use:

**Backend (port 3000)**: Edit `apps/server/src/main.ts` and change the port number.

**Frontend (port 5173)**: Edit `apps/client/vite.config.ts` and change the port in the `server` config.

### Files Not Showing Up

- Make sure your directory path is correct
- Check that files have `.md` or `.markdown` extension
- Look at the server console for file watching messages
- Try refreshing the browser

### WebSocket Connection Issues

- Ensure the backend is running
- Check browser console for WebSocket errors
- Make sure no firewall is blocking the connection

## Next Steps

- Read the full [README.md](README.md) for more details
- Check out [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) for architecture details
- Customize the styling in `apps/client/src/index.css`

Happy documenting! 🚀
