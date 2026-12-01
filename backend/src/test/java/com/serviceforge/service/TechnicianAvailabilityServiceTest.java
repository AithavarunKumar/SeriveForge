package com.serviceforge.service;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.model.Job;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

/**
 * Covers the booking conflict scenarios defined in pipeline/rules/no-overlap-booking.md,
 * including the original exact-start-time case, partial overlaps, contained intervals,
 * travel-buffer overlaps, and a valid non-overlapping booking.
 */
class TechnicianAvailabilityServiceTest {

    private MockDataStore dataStore;
    private TechnicianAvailabilityService service;

    @BeforeEach
    void setUp() {
        dataStore = new MockDataStore();
        dataStore.seed();
        service = new TechnicianAvailabilityService(dataStore);
    }

    @Test
    void booksAJobForAnAvailableTechnician() {
        // 17:00 is after the 14:00-15:30 job's 45-min travel buffer (which ends at 16:15).
        LocalDateTime start = LocalDateTime.now().withHour(17).withMinute(0).withSecond(0).withNano(0);
        LocalDateTime end = start.plusHours(1);

        Job job = service.bookJob(1L, "New Customer", start, end);

        assertEquals("New Customer", job.getCustomerName());
        assertEquals(1L, job.getTechnicianId());
    }

    @Test
    void rejectsABookingAtAnIdenticalStartTimeAsAnExistingJob() {
        LocalDateTime start = LocalDateTime.now().withHour(9).withMinute(0).withSecond(0).withNano(0);
        LocalDateTime end = start.plusHours(1);
        // Technician 1 already has a seeded job starting at 09:00 (see MockDataStore.seed()).

        assertThrows(IllegalStateException.class, () -> service.bookJob(1L, "Conflicting Customer", start, end));
    }

    @Test
    void throwsForAnUnknownTechnician() {
        LocalDateTime start = LocalDateTime.now().plusDays(1);
        LocalDateTime end = start.plusHours(1);

        assertThrows(IllegalArgumentException.class, () -> service.bookJob(999L, "Nobody", start, end));
    }

    // --- Overlap scenarios added for VAR-5 fix ---

    /**
     * Technician 1 has a seeded job 09:00–11:00.
     * A new job starting at 10:30 overlaps it even though the start times differ.
     */
    @Test
    void rejectsPartialOverlap_newJobStartsBeforeExistingEnds() {
        LocalDateTime start = LocalDateTime.now().withHour(10).withMinute(30).withSecond(0).withNano(0);
        LocalDateTime end = start.plusHours(1); // 10:30–11:30 overlaps 09:00–11:00

        assertThrows(IllegalStateException.class,
                () -> service.bookJob(1L, "Overlap Customer", start, end));
    }

    /**
     * A new job completely inside an existing job must also be rejected.
     * Technician 1 has 09:00–11:00; new job 09:30–10:30 is fully contained.
     */
    @Test
    void rejectsContainedOverlap_newJobFullyInsideExistingJob() {
        LocalDateTime start = LocalDateTime.now().withHour(9).withMinute(30).withSecond(0).withNano(0);
        LocalDateTime end = LocalDateTime.now().withHour(10).withMinute(30).withSecond(0).withNano(0);

        assertThrows(IllegalStateException.class,
                () -> service.bookJob(1L, "Contained Customer", start, end));
    }

    /**
     * A new job that starts after the existing job ends but within the 45-minute travel buffer
     * must be rejected.
     * Technician 1 has 09:00–11:00; effective end with buffer = 11:45.
     * New job 11:15–12:15 starts inside the buffer.
     */
    @Test
    void rejectsTravelBufferOverlap_newJobStartsWithinBuffer() {
        LocalDateTime start = LocalDateTime.now().withHour(11).withMinute(15).withSecond(0).withNano(0);
        LocalDateTime end = start.plusHours(1); // 11:15–12:15 is within the 11:00+45m=11:45 buffer

        assertThrows(IllegalStateException.class,
                () -> service.bookJob(1L, "Buffer Overlap Customer", start, end));
    }

    /**
     * A new job that starts after the 45-minute travel buffer of every existing job must succeed.
     * Technician 1 has 09:00–11:00 (buffer ends 11:45) and 14:00–15:30 (buffer ends 16:15).
     * A new job at 12:00–13:00 falls between the two buffered windows and must be accepted.
     */
    @Test
    void acceptsBookingThatClearsAllTravelBuffers() {
        LocalDateTime start = LocalDateTime.now().withHour(12).withMinute(0).withSecond(0).withNano(0);
        LocalDateTime end = start.plusHours(1); // 12:00–13:00: after 11:45 buffer and before 14:00

        Job job = service.bookJob(1L, "Valid Customer", start, end);

        assertEquals("Valid Customer", job.getCustomerName());
        assertEquals(1L, job.getTechnicianId());
    }
}
