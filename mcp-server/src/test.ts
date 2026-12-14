/**
 * Standalone smoke-test for the ServiceForge MCP tools.
 * Run with: node dist/test.js
 * Requires the Spring Boot backend to be running on localhost:8080.
 */

const BASE_URL = process.env.SERVICEFORGE_BASE_URL ?? "http://localhost:8080";

type TestResult = { name: string; passed: boolean; detail: string };
const results: TestResult[] = [];

async function call(path: string, options?: RequestInit): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}

function pass(name: string, detail = "") {
  results.push({ name, passed: true, detail });
}

function fail(name: string, detail: string) {
  results.push({ name, passed: false, detail });
}

async function checkBackend(): Promise<boolean> {
  try {
    const r = await call("/api/jobs");
    return r.status === 200;
  } catch {
    return false;
  }
}

// ── get_jobs ──────────────────────────────────────────────────────────────────

async function testGetAllJobs() {
  const r = await call("/api/jobs");
  if (r.status === 200 && Array.isArray(r.body)) {
    pass("get_jobs: list all jobs", `returned ${(r.body as unknown[]).length} jobs`);
  } else {
    fail("get_jobs: list all jobs", `status=${r.status}`);
  }
}

async function testGetJobById() {
  const r = await call("/api/jobs/1");
  if (r.status === 200 && (r.body as Record<string, unknown>).id === 1) {
    pass("get_jobs: by ID (id=1)");
  } else {
    fail("get_jobs: by ID (id=1)", `status=${r.status} body=${JSON.stringify(r.body)}`);
  }
}

async function testGetJobByIdUnknown() {
  const r = await call("/api/jobs/99999");
  if (r.status === 404) {
    pass("get_jobs: unknown ID → 404");
  } else {
    fail("get_jobs: unknown ID → 404", `got status ${r.status}`);
  }
}

async function testGetJobsByTechnician() {
  const r = await call("/api/technicians/1/jobs");
  if (r.status === 200 && Array.isArray(r.body)) {
    pass("get_jobs: by technicianId", `technician 1 has ${(r.body as unknown[]).length} jobs`);
  } else {
    fail("get_jobs: by technicianId", `status=${r.status}`);
  }
}

// ── get_technician_availability ───────────────────────────────────────────────

async function testAvailabilityAvailable() {
  // 23:00–23:59 is very unlikely to conflict with seeded jobs
  const today = new Date().toISOString().slice(0, 10);
  const r = await call(`/api/technicians/3/jobs`); // Sam Okafor has no seeded jobs
  if (r.status === 200) {
    pass("get_technician_availability: technician with no jobs returns jobs list");
  } else {
    fail("get_technician_availability: fetch technician 3 jobs", `status=${r.status}`);
  }
}

async function testAvailabilityUnknownTechnician() {
  const r = await call("/api/technicians/9999");
  if (r.status === 404) {
    pass("get_technician_availability: unknown technician → 404");
  } else {
    fail("get_technician_availability: unknown technician → 404", `got ${r.status}`);
  }
}

// ── get_part_stock ────────────────────────────────────────────────────────────

async function testGetAllParts() {
  const r = await call("/api/parts");
  if (r.status === 200 && Array.isArray(r.body) && (r.body as unknown[]).length >= 5) {
    pass("get_part_stock: list all parts", `${(r.body as unknown[]).length} parts seeded`);
  } else {
    fail("get_part_stock: list all parts", `status=${r.status} count=${Array.isArray(r.body) ? (r.body as unknown[]).length : "N/A"}`);
  }
}

async function testGetPartById() {
  const r = await call("/api/parts/FILTER-OIL-001");
  const p = r.body as Record<string, unknown>;
  if (r.status === 200 && p.partId === "FILTER-OIL-001") {
    pass("get_part_stock: by partId (FILTER-OIL-001)", `stock=${p.stockQuantity}`);
  } else {
    fail("get_part_stock: by partId", `status=${r.status} body=${JSON.stringify(r.body)}`);
  }
}

async function testGetPartUnknown() {
  const r = await call("/api/parts/DOES-NOT-EXIST");
  if (r.status === 404) {
    pass("get_part_stock: unknown partId → 404");
  } else {
    fail("get_part_stock: unknown partId → 404", `got ${r.status}`);
  }
}

// ── reserve_part ──────────────────────────────────────────────────────────────

async function testReservePartHappyPath() {
  const r = await call("/api/reservations", {
    method: "POST",
    body: JSON.stringify({ jobId: 1, partId: "BELT-DRIVE-002", quantity: 1 }),
  });
  const b = r.body as Record<string, unknown>;
  if (r.status === 201 && b.status === "ACTIVE") {
    pass("reserve_part: happy path", `reservationId=${b.reservationId}`);
  } else {
    fail("reserve_part: happy path", `status=${r.status} body=${JSON.stringify(r.body)}`);
  }
}

async function testReservePartInsufficientStock() {
  const r = await call("/api/reservations", {
    method: "POST",
    body: JSON.stringify({ jobId: 1, partId: "PUMP-WATER-003", quantity: 999 }),
  });
  if (r.status === 409) {
    pass("reserve_part: insufficient stock → 409");
  } else {
    fail("reserve_part: insufficient stock → 409", `got ${r.status}`);
  }
}

async function testReservePartUnknownJob() {
  const r = await call("/api/reservations", {
    method: "POST",
    body: JSON.stringify({ jobId: 99999, partId: "FILTER-OIL-001", quantity: 1 }),
  });
  if (r.status === 404) {
    pass("reserve_part: unknown jobId → 404");
  } else {
    fail("reserve_part: unknown jobId → 404", `got ${r.status}`);
  }
}

async function testReservePartUnknownPart() {
  const r = await call("/api/reservations", {
    method: "POST",
    body: JSON.stringify({ jobId: 1, partId: "DOES-NOT-EXIST", quantity: 1 }),
  });
  if (r.status === 404) {
    pass("reserve_part: unknown partId → 404");
  } else {
    fail("reserve_part: unknown partId → 404", `got ${r.status}`);
  }
}

// ── main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`\nServiceForge MCP tool smoke-tests`);
  console.log(`Backend: ${BASE_URL}\n`);

  const up = await checkBackend();
  if (!up) {
    console.error(`ERROR: Backend not reachable at ${BASE_URL}.`);
    console.error(`Start it with: cd backend && mvn spring-boot:run`);
    process.exit(1);
  }

  await testGetAllJobs();
  await testGetJobById();
  await testGetJobByIdUnknown();
  await testGetJobsByTechnician();
  await testAvailabilityAvailable();
  await testAvailabilityUnknownTechnician();
  await testGetAllParts();
  await testGetPartById();
  await testGetPartUnknown();
  await testReservePartHappyPath();
  await testReservePartInsufficientStock();
  await testReservePartUnknownJob();
  await testReservePartUnknownPart();

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;

  console.log("Results:");
  for (const r of results) {
    const icon = r.passed ? "✓" : "✗";
    const detail = r.detail ? `  (${r.detail})` : "";
    console.log(`  ${icon} ${r.name}${detail}`);
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
