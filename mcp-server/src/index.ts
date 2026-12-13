import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const BASE_URL = process.env.SERVICEFORGE_BASE_URL ?? "http://localhost:8080";
const TRAVEL_BUFFER_MINUTES = 45;

async function callBackend(path: string, options?: RequestInit): Promise<Response> {
  const url = `${BASE_URL}${path}`;
  return fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
}

function backendDown(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "cause" in err &&
    typeof (err as { cause?: { code?: string } }).cause === "object" &&
    (err as { cause?: { code?: string } }).cause?.code === "ECONNREFUSED"
  );
}

function errorText(text: string) {
  return { content: [{ type: "text" as const, text }], isError: true };
}

function okText(text: string) {
  return { content: [{ type: "text" as const, text }] };
}

// ── Tool handlers ──────────────────────────────────────────────────────────────

async function handleGetJobs(args: { jobId?: number; technicianId?: number }) {
  let path: string;
  if (args.jobId !== undefined) {
    path = `/api/jobs/${args.jobId}`;
  } else if (args.technicianId !== undefined) {
    path = `/api/technicians/${args.technicianId}/jobs`;
  } else {
    path = "/api/jobs";
  }

  const res = await callBackend(path);
  const body = await res.json();

  if (res.status === 404) return errorText(`Not found: ${(body as { message: string }).message}`);
  if (!res.ok) return errorText(`Backend error: HTTP ${res.status}`);

  return okText(JSON.stringify(body, null, 2));
}

async function handleGetAvailability(args: {
  technicianId: number;
  startTime: string;
  endTime: string;
}) {
  const { technicianId, startTime, endTime } = args;

  const start = new Date(startTime);
  const end = new Date(endTime);
  if (isNaN(start.getTime()))
    return errorText("Invalid startTime — use ISO format, e.g. 2026-12-15T09:00:00");
  if (isNaN(end.getTime()))
    return errorText("Invalid endTime — use ISO format, e.g. 2026-12-15T11:00:00");
  if (end <= start) return errorText("endTime must be after startTime");

  const techRes = await callBackend(`/api/technicians/${technicianId}`);
  if (techRes.status === 404)
    return errorText(`Technician ${technicianId} not found`);
  const technician = (await techRes.json()) as { id: number; name: string; region: string };

  const jobsRes = await callBackend(`/api/technicians/${technicianId}/jobs`);
  const jobs = (await jobsRes.json()) as Array<{
    id: number;
    customerName: string;
    startTime: string;
    endTime: string;
  }>;

  const bufferMs = TRAVEL_BUFFER_MINUTES * 60 * 1000;
  const conflicts = jobs.filter((job) => {
    const jobStart = new Date(job.startTime);
    const jobEnd = new Date(job.endTime);
    const effectiveEnd = new Date(jobEnd.getTime() + bufferMs);
    return start < effectiveEnd && end > jobStart;
  });

  if (conflicts.length === 0) {
    return okText(
      `Technician ${technician.name} (ID: ${technicianId}, region: ${technician.region}) is AVAILABLE for ${startTime} → ${endTime}.\n` +
        `No conflicts found (45-min travel buffer applied to each existing job).`
    );
  }

  const details = conflicts
    .map(
      (j) =>
        `  Job #${j.id}: ${j.customerName} ${j.startTime} → ${j.endTime} (+${TRAVEL_BUFFER_MINUTES}min buffer)`
    )
    .join("\n");

  return okText(
    `Technician ${technician.name} (ID: ${technicianId}, region: ${technician.region}) is NOT AVAILABLE for ${startTime} → ${endTime}.\n` +
      `Conflicting jobs:\n${details}`
  );
}

async function handleGetPartStock(args: { partId?: string }) {
  const path = args.partId ? `/api/parts/${encodeURIComponent(args.partId)}` : "/api/parts";
  const res = await callBackend(path);
  const body = await res.json();

  if (res.status === 404) return errorText(`Not found: ${(body as { message: string }).message}`);
  if (!res.ok) return errorText(`Backend error: HTTP ${res.status}`);

  if (Array.isArray(body)) {
    const lines = (body as Array<{ partId: string; name: string; stockQuantity: number }>)
      .map((p) => `  ${p.partId}  ${p.name}  —  ${p.stockQuantity} in stock`)
      .join("\n");
    return okText(`Parts inventory (${body.length} parts):\n${lines}`);
  }

  const p = body as { partId: string; name: string; stockQuantity: number };
  return okText(`Part: ${p.name} (${p.partId})\nStock available: ${p.stockQuantity}`);
}

async function handleReservePart(args: { jobId: number; partId: string; quantity: number }) {
  const { jobId, partId, quantity } = args;

  if (!Number.isInteger(quantity) || quantity <= 0)
    return errorText("quantity must be a positive integer");
  if (!partId || !partId.trim()) return errorText("partId must not be blank");

  const res = await callBackend("/api/reservations", {
    method: "POST",
    body: JSON.stringify({ jobId, partId, quantity }),
  });
  const body = await res.json();

  if (res.status === 201) {
    const r = body as {
      reservationId: number;
      jobId: number;
      partId: string;
      quantity: number;
      status: string;
    };
    return okText(
      `Reservation created:\n` +
        `  Reservation ID : ${r.reservationId}\n` +
        `  Job ID         : ${r.jobId}\n` +
        `  Part ID        : ${r.partId}\n` +
        `  Quantity       : ${r.quantity}\n` +
        `  Status         : ${r.status}`
    );
  }

  const msg = (body as { message?: string }).message ?? "Unknown error";
  if (res.status === 404) return errorText(`Not found: ${msg}`);
  if (res.status === 409) return errorText(`Reservation conflict: ${msg}`);
  return errorText(`Error: HTTP ${res.status} — ${msg}`);
}

// ── Server setup ───────────────────────────────────────────────────────────────

const server = new Server(
  { name: "serviceforge-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "get_jobs",
      description:
        "Retrieve job details from ServiceForge. Pass jobId for one job, technicianId to list a technician's jobs, or omit both to list all jobs.",
      inputSchema: {
        type: "object",
        properties: {
          jobId: { type: "number", description: "Specific job ID (optional)" },
          technicianId: {
            type: "number",
            description: "Filter by technician ID (optional)",
          },
        },
        additionalProperties: false,
      },
    },
    {
      name: "get_technician_availability",
      description:
        "Check whether a technician is available for a time window. Applies the 45-minute travel buffer that is added after each existing job's end time.",
      inputSchema: {
        type: "object",
        properties: {
          technicianId: { type: "number", description: "Technician ID" },
          startTime: {
            type: "string",
            description: "Window start in ISO local date-time, e.g. 2026-12-15T09:00:00",
          },
          endTime: {
            type: "string",
            description: "Window end in ISO local date-time, e.g. 2026-12-15T11:00:00",
          },
        },
        required: ["technicianId", "startTime", "endTime"],
        additionalProperties: false,
      },
    },
    {
      name: "get_part_stock",
      description:
        "Retrieve part information and available stock. Pass partId (SKU) for one part, or omit to list all parts.",
      inputSchema: {
        type: "object",
        properties: {
          partId: {
            type: "string",
            description: "Part SKU, e.g. FILTER-OIL-001 (optional — omit to list all)",
          },
        },
        additionalProperties: false,
      },
    },
    {
      name: "reserve_part",
      description:
        "Reserve a part for a job. THIS IS A WRITE OPERATION — deducts stock and creates a reservation record. ALWAYS obtain explicit human approval before calling this tool.",
      annotations: {
        destructiveHint: true,
        confirmationRequired: true,
      },
      inputSchema: {
        type: "object",
        properties: {
          jobId: { type: "number", description: "Job ID to reserve the part for" },
          partId: { type: "string", description: "Part SKU to reserve, e.g. FILTER-OIL-001" },
          quantity: { type: "number", description: "Number of units to reserve (must be ≥ 1)" },
        },
        required: ["jobId", "partId", "quantity"],
        additionalProperties: false,
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "get_jobs")
      return await handleGetJobs(args as { jobId?: number; technicianId?: number });
    if (name === "get_technician_availability")
      return await handleGetAvailability(
        args as { technicianId: number; startTime: string; endTime: string }
      );
    if (name === "get_part_stock")
      return await handleGetPartStock(args as { partId?: string });
    if (name === "reserve_part")
      return await handleReservePart(
        args as { jobId: number; partId: string; quantity: number }
      );

    return errorText(`Unknown tool: ${name}`);
  } catch (err: unknown) {
    if (backendDown(err)) {
      return errorText(
        `Cannot connect to ServiceForge backend at ${BASE_URL}. Is the backend running? (mvn spring-boot:run from /backend)`
      );
    }
    const msg = err instanceof Error ? err.message : String(err);
    return errorText(`Unexpected error: ${msg}`);
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
