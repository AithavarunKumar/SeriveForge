package com.serviceforge.service;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.model.Job;
import com.serviceforge.model.JobStatus;
import com.serviceforge.model.Technician;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Feature 1 — Technician Availability Calendar.
 *
 * See pipeline/features/feature-1-technician-availability.md for the spec this was built against,
 * and pipeline/decisions/feature-1-decisions.md for the decisions referenced below.
 */
@Service
public class TechnicianAvailabilityService {

    /**
     * Decision (see pipeline/decisions/feature-1-decisions.md): every booked job reserves an
     * additional 45-minute travel buffer on top of its own start/end time, to account for the
     * technician getting to the next job. This is what actually limits how many jobs can be
     * scheduled for one technician in a day — anything reasoning about daily capacity needs
     * this number, not a guess.
     */
    public static final int TRAVEL_BUFFER_MINUTES = 45;

    private final MockDataStore dataStore;

    public TechnicianAvailabilityService(MockDataStore dataStore) {
        this.dataStore = dataStore;
    }

    public List<Technician> getAllTechnicians() {
        return dataStore.getAllTechnicians();
    }

    public Optional<Technician> findTechnician(Long technicianId) {
        return dataStore.findTechnician(technicianId);
    }

    public List<Job> getAllJobs() {
        return dataStore.getAllJobs();
    }

    public Optional<Job> getJob(Long jobId) {
        return dataStore.findJob(jobId);
    }

    public List<Job> getJobsForTechnician(Long technicianId) {
        return dataStore.getJobsForTechnician(technicianId);
    }

    /**
     * Books a new job for a technician.
     *
     * Rejects the booking with an {@link IllegalStateException} if the requested interval
     * overlaps any existing job for the same technician, including the 45-minute travel buffer
     * that is appended to each existing job's end time. The method is synchronized to prevent
     * concurrent requests from both passing the conflict check before either saves.
     */
    public synchronized Job bookJob(Long technicianId, String customerName, LocalDateTime startTime, LocalDateTime endTime) {
        Technician technician = dataStore.findTechnician(technicianId)
                .orElseThrow(() -> new IllegalArgumentException("No technician with id " + technicianId));

        List<Job> existingJobs = dataStore.getJobsForTechnician(technicianId);

        // Full-interval overlap check including the 45-minute travel buffer.
        // A conflict exists when: newJob.start < existingEffectiveEnd && newJob.end > existingJob.start
        // See pipeline/rules/no-overlap-booking.md for the authoritative definition.
        Optional<Job> conflictingJob = existingJobs.stream()
                .filter(existing -> {
                    LocalDateTime effectiveEnd = existing.getEndTime().plusMinutes(TRAVEL_BUFFER_MINUTES);
                    return startTime.isBefore(effectiveEnd) && endTime.isAfter(existing.getStartTime());
                })
                .findFirst();

        if (conflictingJob.isPresent()) {
            Job conflict = conflictingJob.get();
            throw new IllegalStateException(
                    "Technician " + technician.getName() + " already has job id=" + conflict.getId()
                    + " from " + conflict.getStartTime() + " to " + conflict.getEndTime()
                    + " (plus 45-min travel buffer) that conflicts with the requested slot");
        }

        Job job = new Job(dataStore.nextJobId(), technicianId, customerName, startTime, endTime, JobStatus.SCHEDULED);
        return dataStore.save(job);
    }
}
