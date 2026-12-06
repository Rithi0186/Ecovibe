package com.ecovibe.repository;

import com.ecovibe.model.PostPollVote;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PostPollVoteRepository extends JpaRepository<PostPollVote, String> {
    List<PostPollVote> findByPostId(String postId);
    Optional<PostPollVote> findByPostIdAndUserId(String postId, String userId);
    void deleteByPostId(String postId);
}
