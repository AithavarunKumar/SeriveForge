package com.serviceforge.model;

public class Part {

    private final String partId;
    private final String name;
    private int stockQuantity;

    public Part(String partId, String name, int stockQuantity) {
        this.partId = partId;
        this.name = name;
        this.stockQuantity = stockQuantity;
    }

    public String getPartId() {
        return partId;
    }

    public String getName() {
        return name;
    }

    public int getStockQuantity() {
        return stockQuantity;
    }

    public void setStockQuantity(int stockQuantity) {
        this.stockQuantity = stockQuantity;
    }
}
