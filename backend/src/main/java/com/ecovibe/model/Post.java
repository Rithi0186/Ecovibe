package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.Collection;
import java.util.UUID;
import java.util.stream.Collectors;

@Entity
@Table(name = "posts")
public class Post {

    @Id
    private String id;

    @JsonProperty("user_id")
    @Column(name = "user_id")
    private String userId;

    @JsonProperty("student_id")
    @Column(name = "student_id")
    private String studentId;

    @Column(columnDefinition = "TEXT")
    private String content;

    @JsonProperty("image_url")
    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    @Column(columnDefinition = "TEXT")
    private String tags; // Comma-separated or JSON array

    @JsonProperty("points_awarded")
    @Column(name = "points_awarded")
    private Integer pointsAwarded = 5;

    @JsonProperty("created_at")
    @Column(name = "created_at")
    private String createdAt;

    public Post() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
        if (this.createdAt == null) this.createdAt = Instant.now().toString();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getStudentId() { return studentId; }
    public void setStudentId(String studentId) { this.studentId = studentId; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getTags() { return tags; }
    public void setTags(Object rawTags) {
        if (rawTags == null) {
            this.tags = null;
        } else if (rawTags instanceof Collection<?> col) {
            this.tags = col.stream().map(String::valueOf).collect(Collectors.joining(", "));
        } else {
            this.tags = String.valueOf(rawTags);
        }
    }

    public Integer getPointsAwarded() { return pointsAwarded; }
    public void setPointsAwarded(Integer pointsAwarded) { this.pointsAwarded = pointsAwarded; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}

