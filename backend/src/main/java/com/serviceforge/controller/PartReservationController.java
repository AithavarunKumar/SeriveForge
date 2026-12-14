package com.serviceforge.controller;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.dto.ApiError;
import com.serviceforge.dto.CreateReservationRequest;
import com.serviceforge.model.Part;
import com.serviceforge.model.PartReservation;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reservations")
public class PartReservationController {

    private final MockDataStore dataStore;

    public PartReservationController(MockDataStore dataStore) {
        this.dataStore = dataStore;
    }

    /**
     * Returns all reservations, optionally filtered by jobId. Read-only; not synchronized.
     */
    @GetMapping
    public ResponseEntity<List<PartReservation>> getReservations(
            @RequestParam(required = false) Long jobId) {
        List<PartReservation> all = dataStore.getAllReservations();
        if (jobId == null) {
            return ResponseEntity.ok(all);
        }
        List<PartReservation> filtered = all.stream()
                .filter(r -> r.getJobId().equals(jobId))
                .collect(Collectors.toList());
        return ResponseEntity.ok(filtered);
    }

    /**
     * Creates a part reservation. Synchronized so the stock check and decrement
     * are atomic — same pattern as TechnicianAvailabilityService.bookJob().
     */
    @PostMapping
    public synchronized ResponseEntity<?> reserve(@Valid @RequestBody CreateReservationRequest req) {
        // AC-2: idempotency — same requestId returns original reservation
        var existing = dataStore.findReservationByRequestId(req.getRequestId());
        if (existing.isPresent()) {
            return ResponseEntity.ok(existing.get());
        }

        // AC-4: job must exist
        if (dataStore.findJob(req.getJobId()).isEmpty()) {
            return ResponseEntity.status(404).body(new ApiError("No job with id " + req.getJobId()));
        }

        // AC-3: one active reservation per job and part; different parts may be reserved for the same job
        if (dataStore.findActiveReservationByJobAndPart(req.getJobId(), req.getPartId()).isPresent()) {
            return ResponseEntity.status(409).body(new ApiError("Active reservation already exists for job " + req.getJobId()
                    + " and part " + req.getPartId()));
        }

        // AC-4: part must exist
        Part part = dataStore.findPart(req.getPartId()).orElse(null);
        if (part == null) {
            return ResponseEntity.status(404).body(new ApiError("No part with id " + req.getPartId()));
        }

        // AC-7: stock check (ReservationCritic inline — fail-safe: any exception here blocks creation)
        if (part.getStockQuantity() < req.getQuantity()) {
            return ResponseEntity.status(409).body(new ApiError(
                    "Insufficient stock for " + part.getName() + ": requested " + req.getQuantity()
                    + " but only " + part.getStockQuantity() + " available"));
        }

        // AC-1: commit — stock and reservation written atomically inside synchronized block
        part.setStockQuantity(part.getStockQuantity() - req.getQuantity());
        PartReservation reservation = new PartReservation(
                dataStore.nextReservationId(), req.getJobId(), req.getPartId(),
                req.getQuantity(), req.getRequestId(), "ACTIVE");
        dataStore.saveReservation(reservation);
        return ResponseEntity.status(201).body(reservation);
    }

    /** AC-5 / AC-6: release a reservation; prevents double-restore. */
    @DeleteMapping("/{id}")
    public synchronized ResponseEntity<?> release(@PathVariable Long id) {
        PartReservation reservation = dataStore.findReservationById(id).orElse(null);
        if (reservation == null) {
            return ResponseEntity.status(404).body(new ApiError("No reservation with id " + id));
        }
        // AC-6: already released
        if ("RELEASED".equals(reservation.getStatus())) {
            return ResponseEntity.status(409).body(new ApiError("Reservation " + id + " is already RELEASED"));
        }
        // AC-5: restore stock, transition to RELEASED
        dataStore.findPart(reservation.getPartId())
                .ifPresent(p -> p.setStockQuantity(p.getStockQuantity() + reservation.getQuantity()));
        reservation.setStatus("RELEASED");
        return ResponseEntity.ok(reservation);
    }
}
