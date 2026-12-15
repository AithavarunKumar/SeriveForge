package com.serviceforge.model;

public class PartReservation {

    private final Long reservationId;
    private final Long jobId;
    private final String partId;
    private final int quantity;
    private final String requestId;
    private String status;

    public PartReservation(Long reservationId, Long jobId, String partId, int quantity, String requestId, String status) {
        this.reservationId = reservationId;
        this.jobId = jobId;
        this.partId = partId;
        this.quantity = quantity;
        this.requestId = requestId;
        this.status = status;
    }

    public Long getReservationId() { return reservationId; }
    public Long getJobId()         { return jobId; }
    public String getPartId()      { return partId; }
    public int getQuantity()       { return quantity; }
    public String getRequestId()   { return requestId; }
    public String getStatus()      { return status; }
    public void setStatus(String status) { this.status = status; }
}
