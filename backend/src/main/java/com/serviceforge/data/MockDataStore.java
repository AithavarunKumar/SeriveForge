package com.serviceforge.data;

import com.serviceforge.model.Job;
import com.serviceforge.model.JobStatus;
import com.serviceforge.model.Part;
import com.serviceforge.model.PartReservation;
import com.serviceforge.model.Technician;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

/**
 * In-memory mock data store. There is no real database in this repo (see AGENTS.md) —
 * everything here resets on restart, which is expected for a training boilerplate.
 */
@Component
public class MockDataStore {

    private final List<Technician> technicians = new ArrayList<>();
    private final List<Job> jobs = new ArrayList<>();
    private final List<Part> parts = new ArrayList<>();
    private final List<PartReservation> reservations = new ArrayList<>();
    private final AtomicLong jobIdSequence = new AtomicLong(1);
    private final AtomicLong reservationIdSequence = new AtomicLong(1);

    @PostConstruct
    public void seed() {
        technicians.add(new Technician(1L, "Jordan Reyes", "North"));
        technicians.add(new Technician(2L, "Priya Nair", "South"));
        technicians.add(new Technician(3L, "Sam Okafor", "East"));

        // Seed a couple of non-overlapping jobs so the calendar isn't empty on first run.
        jobs.add(new Job(nextJobId(), 1L, "Acme Corp",
                LocalDateTime.now().withHour(9).withMinute(0).withSecond(0).withNano(0),
                LocalDateTime.now().withHour(11).withMinute(0).withSecond(0).withNano(0),
                JobStatus.SCHEDULED));
        jobs.add(new Job(nextJobId(), 1L, "Northwind Traders",
                LocalDateTime.now().withHour(14).withMinute(0).withSecond(0).withNano(0),
                LocalDateTime.now().withHour(15).withMinute(30).withSecond(0).withNano(0),
                JobStatus.SCHEDULED));
        jobs.add(new Job(nextJobId(), 2L, "Globex", LocalDateTime.now().withHour(10).withMinute(0).withSecond(0).withNano(0),
                LocalDateTime.now().withHour(12).withMinute(0).withSecond(0).withNano(0),
                JobStatus.SCHEDULED));

        parts.add(new Part("FILTER-OIL-001", "Oil Filter", 15));
        parts.add(new Part("BELT-DRIVE-002", "Drive Belt", 8));
        parts.add(new Part("PUMP-WATER-003", "Water Pump", 4));
        parts.add(new Part("VALVE-CTRL-004", "Control Valve", 12));
        parts.add(new Part("SEAL-KIT-005", "Seal Kit", 6));
    }

    public List<Technician> getAllTechnicians() {
        return Collections.unmodifiableList(technicians);
    }

    public Optional<Technician> findTechnician(Long id) {
        return technicians.stream().filter(t -> t.getId().equals(id)).findFirst();
    }

    public List<Job> getJobsForTechnician(Long technicianId) {
        return jobs.stream()
                .filter(j -> j.getTechnicianId().equals(technicianId))
                .collect(Collectors.toList());
    }

    public List<Job> getAllJobs() {
        return Collections.unmodifiableList(jobs);
    }

    public Optional<Job> findJob(Long id) {
        return jobs.stream().filter(j -> j.getId().equals(id)).findFirst();
    }

    public Job save(Job job) {
        jobs.add(job);
        return job;
    }

    public Long nextJobId() {
        return jobIdSequence.getAndIncrement();
    }

    public List<Part> getAllParts() {
        return Collections.unmodifiableList(parts);
    }

    public Optional<Part> findPart(String partId) {
        return parts.stream().filter(p -> p.getPartId().equals(partId)).findFirst();
    }

    public PartReservation saveReservation(PartReservation reservation) {
        reservations.add(reservation);
        return reservation;
    }

    public Long nextReservationId() {
        return reservationIdSequence.getAndIncrement();
    }

    public List<PartReservation> getAllReservations() {
        return Collections.unmodifiableList(reservations);
    }

    public Optional<PartReservation> findReservationById(Long id) {
        return reservations.stream().filter(r -> r.getReservationId().equals(id)).findFirst();
    }

    public Optional<PartReservation> findReservationByRequestId(String requestId) {
        return reservations.stream().filter(r -> requestId.equals(r.getRequestId())).findFirst();
    }

    public Optional<PartReservation> findActiveReservationByJobAndPart(Long jobId, String partId) {
        return reservations.stream()
                .filter(r -> r.getJobId().equals(jobId)
                        && r.getPartId().equals(partId)
                        && "ACTIVE".equals(r.getStatus()))
                .findFirst();
    }
}
