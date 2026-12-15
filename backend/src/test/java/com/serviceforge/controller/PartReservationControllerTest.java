package com.serviceforge.controller;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.dto.CreateReservationRequest;
import com.serviceforge.model.PartReservation;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Unit tests for PartReservationController.
 * Maps to pipeline/feature2/test-plan.md — TC-01 through TC-18.
 * Uses real MockDataStore (seeded); no Spring context required.
 */
class PartReservationControllerTest {

    private MockDataStore dataStore;
    private PartReservationController controller;

    @BeforeEach
    void setUp() {
        dataStore = new MockDataStore();
        dataStore.seed();
        controller = new PartReservationController(dataStore);
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private CreateReservationRequest req(Long jobId, String partId, int qty, String requestId) {
        CreateReservationRequest r = new CreateReservationRequest();
        r.setJobId(jobId);
        r.setPartId(partId);
        r.setQuantity(qty);
        r.setRequestId(requestId);
        return r;
    }

    // ── AC-1: Happy path ──────────────────────────────────────────────────────

    /** TC-01: POST valid job + sufficient stock → 201 ACTIVE */
    @Test
    void ac1_happyPath_returns201WithActiveStatus() {
        var res = controller.reserve(req(1L, "FILTER-OIL-001", 2, "req-001"));
        assertEquals(201, res.getStatusCode().value());
        PartReservation body = (PartReservation) res.getBody();
        assertNotNull(body);
        assertEquals("ACTIVE", body.getStatus());
        assertEquals("FILTER-OIL-001", body.getPartId());
    }

    /** TC-02: Stock is decremented after reservation */
    @Test
    void ac1_stockIsDecrementedAfterReservation() {
        int before = dataStore.findPart("FILTER-OIL-001").get().getStockQuantity();
        controller.reserve(req(1L, "FILTER-OIL-001", 3, "req-002"));
        int after = dataStore.findPart("FILTER-OIL-001").get().getStockQuantity();
        assertEquals(before - 3, after);
    }

    // ── AC-2: Idempotency ─────────────────────────────────────────────────────

    /** TC-03: Same requestId twice → 200, same reservation object */
    @Test
    void ac2_sameRequestIdReturnsSameReservationWith200() {
        controller.reserve(req(1L, "FILTER-OIL-001", 2, "req-idem"));
        var second = controller.reserve(req(1L, "FILTER-OIL-001", 2, "req-idem"));
        assertEquals(200, second.getStatusCode().value());
        PartReservation body = (PartReservation) second.getBody();
        assertNotNull(body);
        assertEquals("req-idem", body.getRequestId());
    }

    /** TC-04: Stock decremented exactly once for idempotent request */
    @Test
    void ac2_stockDecrementedOnlyOnce() {
        int before = dataStore.findPart("FILTER-OIL-001").get().getStockQuantity();
        controller.reserve(req(1L, "FILTER-OIL-001", 2, "req-once"));
        controller.reserve(req(1L, "FILTER-OIL-001", 2, "req-once"));
        int after = dataStore.findPart("FILTER-OIL-001").get().getStockQuantity();
        assertEquals(before - 2, after);
    }

    // ── AC-3: Duplicate reservation for the same job and part ────────────────

    /** TC-05: Different parts can each be reserved actively for the same job. */
    @Test
    void ac3_differentPartsForSameJob_return201() {
        var first = controller.reserve(req(1L, "FILTER-OIL-001", 2, "req-first"));
        var second = controller.reserve(req(1L, "BELT-DRIVE-002", 1, "req-second"));
        assertEquals(201, first.getStatusCode().value());
        assertEquals(201, second.getStatusCode().value());
    }

    /** A second active reservation for the same job and part is rejected. */
    @Test
    void ac3_duplicateJobAndPart_differentRequestId_returns409() {
        controller.reserve(req(1L, "FILTER-OIL-001", 2, "req-first-part"));
        var second = controller.reserve(req(1L, "FILTER-OIL-001", 1, "req-second-part"));
        assertEquals(409, second.getStatusCode().value());
    }

    /** A released reservation for the same job and part does not block a later reservation. */
    @Test
    void ac3_releasedJobAndPart_canBeReservedAgain() {
        var first = (PartReservation) controller.reserve(
                req(1L, "FILTER-OIL-001", 1, "req-released-first")).getBody();
        controller.release(first.getReservationId());

        var second = controller.reserve(
                req(1L, "FILTER-OIL-001", 1, "req-released-second"));

        assertEquals(201, second.getStatusCode().value());
        assertEquals("ACTIVE", ((PartReservation) second.getBody()).getStatus());
    }

    // ── AC-4: Invalid IDs ─────────────────────────────────────────────────────

    /** TC-06: Unknown jobId → 404 */
    @Test
    void ac4_unknownJobId_returns404() {
        var res = controller.reserve(req(999L, "FILTER-OIL-001", 1, "req-404j"));
        assertEquals(404, res.getStatusCode().value());
    }

    /** TC-07: Unknown partId → 404 */
    @Test
    void ac4_unknownPartId_returns404() {
        var res = controller.reserve(req(1L, "NO-SUCH-PART", 1, "req-404p"));
        assertEquals(404, res.getStatusCode().value());
    }

    // ── AC-5: Release ─────────────────────────────────────────────────────────

    /** TC-08: DELETE active reservation → 200, status RELEASED */
    @Test
    void ac5_deleteActiveReservation_returns200AndStatusReleased() {
        controller.reserve(req(1L, "FILTER-OIL-001", 2, "req-rel"));
        Long id = ((PartReservation) controller.reserve(req(1L, "FILTER-OIL-001", 2, "req-rel")).getBody()).getReservationId();
        var res = controller.release(id);
        assertEquals(200, res.getStatusCode().value());
        assertEquals("RELEASED", ((PartReservation) res.getBody()).getStatus());
    }

    /** TC-09: Stock restored after release */
    @Test
    void ac5_stockRestoredAfterRelease() {
        int before = dataStore.findPart("FILTER-OIL-001").get().getStockQuantity();
        var created = (PartReservation) controller.reserve(req(1L, "FILTER-OIL-001", 3, "req-rst")).getBody();
        controller.release(created.getReservationId());
        int after = dataStore.findPart("FILTER-OIL-001").get().getStockQuantity();
        assertEquals(before, after);
    }

    /** TC-10: Double DELETE idempotent, stock unchanged */
    @Test
    void ac5_deleteTwice_idempotent() {
        var created = (PartReservation) controller.reserve(req(1L, "FILTER-OIL-001", 3, "req-rst2")).getBody();
        controller.release(created.getReservationId());
        int stockAfterFirstRelease = dataStore.findPart("FILTER-OIL-001").get().getStockQuantity();

        var second = controller.release(created.getReservationId());
        assertEquals(409, second.getStatusCode().value());
        assertEquals(stockAfterFirstRelease, dataStore.findPart("FILTER-OIL-001").get().getStockQuantity());
    }

    // ── AC-7: Concurrency ─────────────────────────────────────────────────────

    /** TC-11/12: Two concurrent POSTs for the last unit — exactly one 201, one 409; no over-commit */
    @Test
    void ac7_concurrentRequests_exactlyOneSucceedsAndStockNeverGoesBelowZero() throws Exception {
        // Set stock to exactly 1
        dataStore.findPart("PUMP-WATER-003").get().setStockQuantity(1);

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch go    = new CountDownLatch(1);
        List<ResponseEntity<?>> results = new ArrayList<>();

        ExecutorService pool = Executors.newFixedThreadPool(2);
        for (int i = 0; i < 2; i++) {
            final int idx = i;
            pool.submit(() -> {
                ready.countDown();
                try { go.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                results.add(controller.reserve(req(1L, "PUMP-WATER-003", 1, "req-conc-" + idx)));
            });
        }
        ready.await();
        go.countDown();
        pool.shutdown();
        while (!pool.isTerminated()) Thread.sleep(10);

        long created  = results.stream().filter(r -> r.getStatusCode().value() == 201).count();
        long conflict = results.stream().filter(r -> r.getStatusCode().value() == 409).count();
        assertEquals(1, created,  "Exactly one request must succeed");
        assertEquals(1, conflict, "Exactly one request must be rejected");
        assertTrue(dataStore.findPart("PUMP-WATER-003").get().getStockQuantity() >= 0,
                "Stock must never go negative");
    }

    // ── EC-2: Zero stock ──────────────────────────────────────────────────────

    /** TC-14: Zero stock → 409, stock unchanged */
    @Test
    void ec2_zeroStock_returns409() {
        dataStore.findPart("PUMP-WATER-003").get().setStockQuantity(0);
        var res = controller.reserve(req(2L, "PUMP-WATER-003", 1, "req-zero"));
        assertEquals(409, res.getStatusCode().value());
        assertEquals(0, dataStore.findPart("PUMP-WATER-003").get().getStockQuantity());
    }

    // ── EC-10: Non-existent reservation for DELETE ────────────────────────────

    /** TC-18: DELETE non-existent reservationId → 404 */
    @Test
    void ec10_deleteNonExistentReservation_returns404() {
        var res = controller.release(99999L);
        assertEquals(404, res.getStatusCode().value());
    }
}
