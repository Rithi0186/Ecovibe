package com.ecovibe.repository;

import com.ecovibe.model.PostComment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PostCommentRepository extends JpaRepository<PostComment, String> {
    List<PostComment> findByPostId(String postId);
    void deleteByPostId(String postId);
}

