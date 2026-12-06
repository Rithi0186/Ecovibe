package com.ecovibe.controller;

import com.ecovibe.model.Post;
import com.ecovibe.model.PostComment;
import com.ecovibe.model.PostLike;
import com.ecovibe.model.PostPollVote;
import com.ecovibe.repository.PostCommentRepository;
import com.ecovibe.repository.PostLikeRepository;
import com.ecovibe.repository.PostPollVoteRepository;
import com.ecovibe.repository.PostRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class PostController {

    private final PostRepository postRepository;
    private final PostLikeRepository postLikeRepository;
    private final PostCommentRepository postCommentRepository;
    private final PostPollVoteRepository postPollVoteRepository;

    public PostController(PostRepository postRepository,
                          PostLikeRepository postLikeRepository,
                          PostCommentRepository postCommentRepository,
                          PostPollVoteRepository postPollVoteRepository) {
        this.postRepository = postRepository;
        this.postLikeRepository = postLikeRepository;
        this.postCommentRepository = postCommentRepository;
        this.postPollVoteRepository = postPollVoteRepository;
    }

    // --- Posts ---
    @GetMapping("/posts")
    public List<Post> getAllPosts(@RequestParam(required = false) String user_id) {
        if (user_id != null && !user_id.isBlank()) {
            return postRepository.findByUserId(user_id);
        }
        return postRepository.findAll();
    }

    @GetMapping("/posts/{id}")
    public ResponseEntity<Post> getPostById(@PathVariable String id) {
        return postRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/posts")
    public Post createPost(@RequestBody Post post) {
        return postRepository.save(post);
    }

    @DeleteMapping("/posts/{id}")
    @Transactional
    public ResponseEntity<Void> deletePost(@PathVariable String id) {
        if (postRepository.existsById(id)) {
            postLikeRepository.deleteByPostId(id);
            postCommentRepository.deleteByPostId(id);
            postPollVoteRepository.deleteByPostId(id);
            postRepository.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }

    // --- Post Likes ---
    @GetMapping("/post-likes")
    public List<PostLike> getLikes(@RequestParam(required = false) String post_id) {
        if (post_id != null && !post_id.isBlank()) {
            return postLikeRepository.findByPostId(post_id);
        }
        return postLikeRepository.findAll();
    }

    @PostMapping("/post-likes")
    public PostLike addLike(@RequestBody PostLike like) {
        return postLikeRepository.findByPostIdAndUserId(like.getPostId(), like.getUserId())
                .orElseGet(() -> postLikeRepository.save(like));
    }

    @DeleteMapping("/post-likes/{id}")
    public ResponseEntity<Void> removeLike(@PathVariable String id) {
        if (postLikeRepository.existsById(id)) {
            postLikeRepository.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }

    // --- Post Comments ---
    @GetMapping("/post-comments")
    public List<PostComment> getComments(@RequestParam(required = false) String post_id) {
        if (post_id != null && !post_id.isBlank()) {
            return postCommentRepository.findByPostId(post_id);
        }
        return postCommentRepository.findAll();
    }

    @PostMapping("/post-comments")
    public PostComment addComment(@RequestBody PostComment comment) {
        return postCommentRepository.save(comment);
    }

    @DeleteMapping("/post-comments/{id}")
    public ResponseEntity<Void> removeComment(@PathVariable String id) {
        if (postCommentRepository.existsById(id)) {
            postCommentRepository.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }

    // --- Post Poll Votes ---
    @GetMapping("/post-poll-votes")
    public List<PostPollVote> getPollVotes(@RequestParam(required = false) String post_id) {
        if (post_id != null && !post_id.isBlank()) {
            return postPollVoteRepository.findByPostId(post_id);
        }
        return postPollVoteRepository.findAll();
    }

    @PostMapping("/post-poll-votes")
    public PostPollVote castPollVote(@RequestBody PostPollVote vote) {
        return postPollVoteRepository.findByPostIdAndUserId(vote.getPostId(), vote.getUserId())
                .map(existing -> {
                    existing.setOptionIndex(vote.getOptionIndex());
                    return postPollVoteRepository.save(existing);
                })
                .orElseGet(() -> postPollVoteRepository.save(vote));
    }
}
