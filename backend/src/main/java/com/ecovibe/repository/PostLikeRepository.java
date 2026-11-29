package com.ecovibe.repository;

import com.ecovibe.model.PostLike;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PostLikeRepository extends JpaRepository<PostLike, String> {
    List<PostLike> findByPostId(String postId);
    Optional<PostLike> findByPostIdAndUserId(String postId, String userId);
    void deleteByPostId(String postId);
}

