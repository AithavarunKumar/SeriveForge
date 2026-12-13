package com.serviceforge.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class CreateReservationRequest {

    @NotNull
    private Long jobId;

    @NotBlank
    private String partId;

    @NotNull
    @Min(1)
    private Integer quantity;

    @NotBlank
    private String requestId;

    public Long getJobId()             { return jobId; }
    public void setJobId(Long jobId)   { this.jobId = jobId; }

    public String getPartId()                { return partId; }
    public void setPartId(String partId)     { this.partId = partId; }

    public Integer getQuantity()             { return quantity; }
    public void setQuantity(Integer q)       { this.quantity = q; }

    public String getRequestId()             { return requestId; }
    public void setRequestId(String id)      { this.requestId = id; }
}
