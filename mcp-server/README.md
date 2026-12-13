# ServiceForge MCP Server

A Model Context Protocol (MCP) server that exposes ServiceForge backend capabilities to Claude Code. It connects to the Spring Boot backend over HTTP and provides four tools for reading and writing live ServiceForge data.

## Tools

| Tool | Type | Description |
|---|---|---|
| `get_jobs` | read | List all jobs, jobs by technician, or a single job by ID |
| `get_technician_availability` | read | Check if a technician is free for a time window (applies 45-min travel buffer) |
| `get_part_stock` | read | List all parts or look up a single part by SKU |
| `reserve_part` | **write** | Reserve a part for a job — requires explicit human approval |

## Setup

### Prerequisites

- Node.js 18 or later
- Spring Boot backend running on `http://localhost:8080`

### Build

```bash
cd mcp-server
npm install
npm run build        # compiles TypeScript → dist/
```

### Configure backend URL (optional)

The server defaults to `http://localhost:8080`. Override with an environment variable:

```bash
SERVICEFORGE_BASE_URL=http://my-host:8080 node dist/index.js
```

## Running tests

Start the Spring Boot backend first:

```bash
cd backend
mvn spring-boot:run
```

Then in a separate terminal:

```bash
cd mcp-server
npm test             # runs dist/test.js against localhost:8080
```

Expected output: 13 tests covering all four tools, including invalid inputs, unknown IDs/SKUs, insufficient stock, and backend downtime detection.

## Connecting to Claude Code

The `.mcp.json` at the project root registers this server automatically. After building, Claude Code will launch the server when the project is opened.

```json
{
  "mcpServers": {
    "serviceforge": {
      "command": "node",
      "args": ["mcp-server/dist/index.js"],
      "env": {
        "SERVICEFORGE_BASE_URL": "http://localhost:8080"
      }
    }
  }
}
```

### Invoking tools in Claude Code

```
# Read tools — call directly
mcp__serviceforge__get_jobs
mcp__serviceforge__get_technician_availability
mcp__serviceforge__get_part_stock

# Write tool — confirm with the user first, then call
mcp__serviceforge__reserve_part
```

Do not invoke MCP tools for tasks that only require reading source code or feature specs — those don't need a live backend.

## Backend endpoints added for MCP

These minimal endpoints were added to support the MCP server:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/jobs` | List all jobs |
| `GET` | `/api/jobs/{id}` | Get one job |
| `GET` | `/api/parts` | List all parts + stock |
| `GET` | `/api/parts/{partId}` | Get one part |
| `POST` | `/api/reservations` | Create a part reservation |

The parts data model (`Part`, `PartReservation`) and seeded inventory are a minimal prerequisite for the MCP tools — not the full Feature 2 implementation (which adds idempotency, userId, ReservationCritic, etc.).
