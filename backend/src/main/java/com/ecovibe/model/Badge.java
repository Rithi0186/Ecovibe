package com.ecovibe.model;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "badges")
public class Badge {

    @Id
    private String id;

    private String name;
    private String description;
    private String icon = "award";
    private String requirement;

    public Badge() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
    }

    public Badge(String name, String description, String icon, String requirement) {
        this();
        this.name = name;
        this.description = description;
        this.icon = icon;
        this.requirement = requirement;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }

    public String getRequirement() { return requirement; }
    public void setRequirement(String requirement) { this.requirement = requirement; }
}

