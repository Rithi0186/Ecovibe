package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "campus_points")
public class CampusPoint {

    @Id
    private String id;

    private String name;
    private String description;
    private Double lat;
    private Double lng;

    @JsonProperty("map_x")
    @Column(name = "map_x")
    private Double mapX;

    @JsonProperty("map_y")
    @Column(name = "map_y")
    private Double mapY;

    private String icon = "map-pin";

    public CampusPoint() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
    }

    public CampusPoint(String name, String description, Double lat, Double lng, Double mapX, Double mapY, String icon) {
        this();
        this.name = name;
        this.description = description;
        this.lat = lat;
        this.lng = lng;
        this.mapX = mapX;
        this.mapY = mapY;
        this.icon = icon;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Double getLat() { return lat; }
    public void setLat(Double lat) { this.lat = lat; }

    public Double getLng() { return lng; }
    public void setLng(Double lng) { this.lng = lng; }

    public Double getMapX() { return mapX; }
    public void setMapX(Double mapX) { this.mapX = mapX; }

    public Double getMapY() { return mapY; }
    public void setMapY(Double mapY) { this.mapY = mapY; }

    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }
}

