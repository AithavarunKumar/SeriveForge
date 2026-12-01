package com.serviceforge.controller;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.dto.ApiError;
import com.serviceforge.dto.CreateReservationRequest;
import com.serviceforge.model.Part;
import com.serviceforge.model.PartReservation;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reservations")
public class PartReservationController {

    private final MockDataStore dataStore;

    public PartReservationController(MockDataStore dataStore) {
        this.dataStore = dataStore;
    }

    /**
     * Creates a part reservation for a job. Synchronized to prevent concurrent requests
     * from both passing the stock check before either deducts, following the same pattern
     * as TechnicianAvailabilityService.bookJob().
     */
    @PostMapping
    public synchronized ResponseEntity<?> reserve(@Valid @RequestBody CreateReservationRequest request) {
        if (dataStore.findJob(request.getJobId()).isEmpty()) {
            return ResponseEntity.status(404).body(new ApiError("No job with id " + request.getJobId()));
        }

        Part part = dataStore.findPart(request.getPartId()).orElse(null);
        if (part == null) {
            return ResponseEntity.status(404).body(new ApiError("No part with id " + request.getPartId()));
        }

        if (part.getStockQuantity() < request.getQuantity()) {
            return ResponseEntity.status(409).body(new ApiError(
                    "Insufficient stock for " + part.getName() + ": requested " + request.getQuantity()
                    + " but only " + part.getStockQuantity() + " available"));
        }

        part.setStockQuantity(part.getStockQuantity() - request.getQuantity());
        PartReservation reservation = new PartReservation(
                dataStore.nextReservationId(),
                request.getJobId(),
                request.getPartId(),
                request.getQuantity(),
                "ACTIVE");
        dataStore.saveReservation(reservation);
        return ResponseEntity.status(201).body(reservation);
    }
}
