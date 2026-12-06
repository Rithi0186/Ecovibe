package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.ObjectMapper;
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

    @JsonProperty("post_type")
    @Column(name = "post_type")
    private String postType = "story";

    @Column(columnDefinition = "TEXT")
    private String content;

    @JsonProperty("image_url")
    @Column(name = "image_url", columnDefinition = "LONGTEXT")
    private String imageUrl;

    @JsonProperty("media_urls")
    @Column(name = "media_urls", columnDefinition = "LONGTEXT")
    private String mediaUrls;

    @Column
    private String location;

    @JsonProperty("poll_question")
    @Column(name = "poll_question", columnDefinition = "TEXT")
    private String pollQuestion;

    @JsonProperty("poll_options")
    @Column(name = "poll_options", columnDefinition = "TEXT")
    private String pollOptions;

    @JsonProperty("poll_ends_at")
    @Column(name = "poll_ends_at")
    private String pollEndsAt;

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

    public String getPostType() { return postType; }
    public void setPostType(String postType) { this.postType = postType; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getMediaUrls() { return mediaUrls; }
    public void setMediaUrls(Object rawMediaUrls) {
        if (rawMediaUrls == null) {
            this.mediaUrls = null;
        } else if (rawMediaUrls instanceof String str) {
            this.mediaUrls = str;
        } else {
            try {
                this.mediaUrls = new ObjectMapper().writeValueAsString(rawMediaUrls);
            } catch (Exception e) {
                this.mediaUrls = String.valueOf(rawMediaUrls);
            }
        }
    }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getPollQuestion() { return pollQuestion; }
    public void setPollQuestion(String pollQuestion) { this.pollQuestion = pollQuestion; }

    public String getPollOptions() { return pollOptions; }
    public void setPollOptions(Object rawPollOptions) {
        if (rawPollOptions == null) {
            this.pollOptions = null;
        } else if (rawPollOptions instanceof String str) {
            this.pollOptions = str;
        } else {
            try {
                this.pollOptions = new ObjectMapper().writeValueAsString(rawPollOptions);
            } catch (Exception e) {
                this.pollOptions = String.valueOf(rawPollOptions);
            }
        }
    }

    public String getPollEndsAt() { return pollEndsAt; }
    public void setPollEndsAt(String pollEndsAt) { this.pollEndsAt = pollEndsAt; }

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
