package com.ecovibe.controller;

import com.ecovibe.model.*;
import com.ecovibe.repository.*;
import com.ecovibe.security.ProfileAuthorizationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/db")
@CrossOrigin(origins = "*")
public class GenericDbController {

    private final ProfileRepository profileRepository;
    private final ProfileAuthorizationService profileAuthorizationService;
    private final CO2LogRepository co2LogRepository;
    private final MarketplaceListingRepository listingRepository;
    private final SwapRequestRepository swapRequestRepository;
    private final CampusPointRepository campusPointRepository;
    private final PostRepository postRepository;
    private final PostLikeRepository postLikeRepository;
    private final PostCommentRepository postCommentRepository;
    private final PostPollVoteRepository postPollVoteRepository;
    private final ChallengeRepository challengeRepository;
    private final ChallengeCompletionRepository completionRepository;
    private final RewardRepository rewardRepository;
    private final RedemptionRepository redemptionRepository;
    private final BadgeRepository badgeRepository;
    private final UserBadgeRepository userBadgeRepository;
    private final WasteReportRepository wasteReportRepository;
    private final EcoDriveRepository ecoDriveRepository;
    private final DriveParticipationRepository participationRepository;
    private final ObjectMapper objectMapper;

    public GenericDbController(
            ProfileRepository profileRepository,
            ProfileAuthorizationService profileAuthorizationService,
            CO2LogRepository co2LogRepository,
            MarketplaceListingRepository listingRepository,
            SwapRequestRepository swapRequestRepository,
            CampusPointRepository campusPointRepository,
            PostRepository postRepository,
            PostLikeRepository postLikeRepository,
            PostCommentRepository postCommentRepository,
            PostPollVoteRepository postPollVoteRepository,
            ChallengeRepository challengeRepository,
            ChallengeCompletionRepository completionRepository,
            RewardRepository rewardRepository,
            RedemptionRepository redemptionRepository,
            BadgeRepository badgeRepository,
            UserBadgeRepository userBadgeRepository,
            WasteReportRepository wasteReportRepository,
            EcoDriveRepository ecoDriveRepository,
            DriveParticipationRepository participationRepository,
            ObjectMapper objectMapper) {
        this.profileRepository = profileRepository;
        this.profileAuthorizationService = profileAuthorizationService;
        this.co2LogRepository = co2LogRepository;
        this.listingRepository = listingRepository;
        this.swapRequestRepository = swapRequestRepository;
        this.campusPointRepository = campusPointRepository;
        this.postRepository = postRepository;
        this.postLikeRepository = postLikeRepository;
        this.postCommentRepository = postCommentRepository;
        this.postPollVoteRepository = postPollVoteRepository;
        this.challengeRepository = challengeRepository;
        this.completionRepository = completionRepository;
        this.rewardRepository = rewardRepository;
        this.redemptionRepository = redemptionRepository;
        this.badgeRepository = badgeRepository;
        this.userBadgeRepository = userBadgeRepository;
        this.wasteReportRepository = wasteReportRepository;
        this.ecoDriveRepository = ecoDriveRepository;
        this.participationRepository = participationRepository;
        this.objectMapper = objectMapper;
    }

    private String normalize(String table) {
        return table.toLowerCase().replace("-", "_").trim();
    }

    @GetMapping("/{table}")
    public List<?> getAll(@PathVariable String table, @RequestParam Map<String, String> params) {
        String t = normalize(table);
        switch (t) {
            case "profiles":
                return profileRepository.findAll();
            case "co2_logs":
                if (params.containsKey("user_id")) return co2LogRepository.findByUserId(params.get("user_id"));
                return co2LogRepository.findAll();
            case "marketplace_listings":
                if (params.containsKey("type") && params.containsKey("status"))
                    return listingRepository.findByTypeAndStatus(params.get("type"), params.get("status"));
                if (params.containsKey("status"))
                    return listingRepository.findByStatus(params.get("status"));
                if (params.containsKey("user_id"))
                    return listingRepository.findByUserId(params.get("user_id"));
                return listingRepository.findAll();
            case "swap_requests":
                if (params.containsKey("listing_id") && params.containsKey("status"))
                    return swapRequestRepository.findByListingIdAndStatus(params.get("listing_id"), params.get("status"));
                if (params.containsKey("listing_id"))
                    return swapRequestRepository.findByListingId(params.get("listing_id"));
                if (params.containsKey("buyer_id"))
                    return swapRequestRepository.findByBuyerId(params.get("buyer_id"));
                if (params.containsKey("seller_id"))
                    return swapRequestRepository.findBySellerId(params.get("seller_id"));
                return swapRequestRepository.findAll();
            case "campus_points":
                return campusPointRepository.findAll();
            case "posts":
                if (params.containsKey("user_id")) return postRepository.findByUserId(params.get("user_id"));
                return postRepository.findAll();
            case "post_likes":
                if (params.containsKey("post_id")) return postLikeRepository.findByPostId(params.get("post_id"));
                return postLikeRepository.findAll();
            case "post_comments":
                if (params.containsKey("post_id")) return postCommentRepository.findByPostId(params.get("post_id"));
                return postCommentRepository.findAll();
            case "post_poll_votes":
                if (params.containsKey("post_id")) return postPollVoteRepository.findByPostId(params.get("post_id"));
                return postPollVoteRepository.findAll();
            case "challenges":
                if (params.containsKey("active")) return challengeRepository.findByActive(Boolean.parseBoolean(params.get("active")));
                return challengeRepository.findAll();
            case "challenge_completions":
                if (params.containsKey("user_id")) return completionRepository.findByUserId(params.get("user_id"));
                return completionRepository.findAll();
            case "rewards":
                if (params.containsKey("active")) return rewardRepository.findByActive(Boolean.parseBoolean(params.get("active")));
                return rewardRepository.findAll();
            case "redemptions":
                if (params.containsKey("user_id")) return redemptionRepository.findByUserId(params.get("user_id"));
                return redemptionRepository.findAll();
            case "badges":
                return badgeRepository.findAll();
            case "user_badges":
                if (params.containsKey("user_id")) return userBadgeRepository.findByUserId(params.get("user_id"));
                return userBadgeRepository.findAll();
            case "waste_reports":
                if (params.containsKey("user_id")) return wasteReportRepository.findByUserId(params.get("user_id"));
                return wasteReportRepository.findAll();
            case "eco_drives":
                return ecoDriveRepository.findAll();
            case "drive_participation":
            case "drive_participations":
                if (params.containsKey("user_id")) return participationRepository.findByUserId(params.get("user_id"));
                if (params.containsKey("drive_id")) return participationRepository.findByDriveId(params.get("drive_id"));
                return participationRepository.findAll();
            default:
                return Collections.emptyList();
        }
    }

    @GetMapping("/{table}/{id}")
    public ResponseEntity<?> getById(@PathVariable String table, @PathVariable String id) {
        String t = normalize(table);
        switch (t) {
            case "profiles":
                return profileRepository.findById(id).or(() -> profileRepository.findByStudentId(id)).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "co2_logs":
                return co2LogRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "marketplace_listings":
                return listingRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "swap_requests":
                return swapRequestRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "campus_points":
                return campusPointRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "posts":
                return postRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "challenges":
                return challengeRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "challenge_completions":
                return completionRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "rewards":
                return rewardRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "badges":
                return badgeRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "waste_reports":
                return wasteReportRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            case "eco_drives":
                return ecoDriveRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
            default:
                return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/{table}")
    public Object insert(
            @PathVariable String table,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> data) {
        String t = normalize(table);
        switch (t) {
            case "profiles": {
                profileAuthorizationService.requireAdmin(authHeader);
                Profile profile = objectMapper.convertValue(data, Profile.class);
                if (profile.getId() != null && profileRepository.existsById(profile.getId())) {
                    throw new ProfileAuthorizationService.HttpAccessException(HttpStatus.CONFLICT, "Profile already exists");
                }
                return profileRepository.save(profile);
            }
            case "co2_logs":
                return co2LogRepository.save(objectMapper.convertValue(data, CO2Log.class));
            case "marketplace_listings":
                return listingRepository.save(objectMapper.convertValue(data, MarketplaceListing.class));
            case "swap_requests":
                return swapRequestRepository.save(objectMapper.convertValue(data, SwapRequest.class));
            case "campus_points":
                return campusPointRepository.save(objectMapper.convertValue(data, CampusPoint.class));
            case "posts":
                return postRepository.save(objectMapper.convertValue(data, Post.class));
            case "post_likes":
                PostLike like = objectMapper.convertValue(data, PostLike.class);
                return postLikeRepository.findByPostIdAndUserId(like.getPostId(), like.getUserId())
                        .orElseGet(() -> postLikeRepository.save(like));
            case "post_comments":
                return postCommentRepository.save(objectMapper.convertValue(data, PostComment.class));
            case "post_poll_votes":
                PostPollVote vote = objectMapper.convertValue(data, PostPollVote.class);
                return postPollVoteRepository.findByPostIdAndUserId(vote.getPostId(), vote.getUserId())
                        .map(existing -> {
                            existing.setOptionIndex(vote.getOptionIndex());
                            return postPollVoteRepository.save(existing);
                        })
                        .orElseGet(() -> postPollVoteRepository.save(vote));
            case "challenges":
                return challengeRepository.save(objectMapper.convertValue(data, Challenge.class));
            case "challenge_completions":
                return completionRepository.save(objectMapper.convertValue(data, ChallengeCompletion.class));
            case "rewards":
                return rewardRepository.save(objectMapper.convertValue(data, Reward.class));
            case "redemptions":
                return redemptionRepository.save(objectMapper.convertValue(data, Redemption.class));
            case "badges":
                return badgeRepository.save(objectMapper.convertValue(data, Badge.class));
            case "user_badges":
                UserBadge ub = objectMapper.convertValue(data, UserBadge.class);
                return userBadgeRepository.findByUserIdAndBadgeId(ub.getUserId(), ub.getBadgeId())
                        .orElseGet(() -> userBadgeRepository.save(ub));
            case "waste_reports":
                return wasteReportRepository.save(objectMapper.convertValue(data, WasteReport.class));
            case "eco_drives":
                return ecoDriveRepository.save(objectMapper.convertValue(data, EcoDrive.class));
            case "drive_participation":
            case "drive_participations":
                DriveParticipation dp = objectMapper.convertValue(data, DriveParticipation.class);
                return participationRepository.findByDriveIdAndUserId(dp.getDriveId(), dp.getUserId())
                        .orElseGet(() -> participationRepository.save(dp));
            default:
                throw new IllegalArgumentException("Unknown table: " + table);
        }
    }

    @PutMapping("/{table}/{id}")
    public Object update(
            @PathVariable String table,
            @PathVariable String id,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> updates) {
        String t = normalize(table);
        switch (t) {
            case "profiles":
                return profileAuthorizationService.updateProfileAuthorized(authHeader, id, updates);
            case "marketplace_listings":
                return listingRepository.findById(id).map(l -> {
                    MarketplaceListingController.applyUpdates(l, updates);
                    return listingRepository.save(l);
                }).orElseThrow();
            case "swap_requests":
                return swapRequestRepository.findById(id).map(s -> {
                    if (updates.containsKey("status")) s.setStatus((String) updates.get("status"));
                    return swapRequestRepository.save(s);
                }).orElseThrow();
            case "challenge_completions":
                return completionRepository.findById(id).map(c -> {
                    if (updates.containsKey("status")) c.setStatus((String) updates.get("status"));
                    return completionRepository.save(c);
                }).orElseThrow();
            case "waste_reports":
                return wasteReportRepository.findById(id).map(w -> {
                    if (updates.containsKey("status")) w.setStatus((String) updates.get("status"));
                    return wasteReportRepository.save(w);
                }).orElseThrow();
            case "eco_drives":
                return ecoDriveRepository.findById(id).map(d -> {
                    if (updates.containsKey("status")) d.setStatus((String) updates.get("status"));
                    if (updates.containsKey("title")) d.setTitle((String) updates.get("title"));
                    if (updates.containsKey("description")) d.setDescription((String) updates.get("description"));
                    if (updates.containsKey("code")) d.setCode((String) updates.get("code"));
                    return ecoDriveRepository.save(d);
                }).orElseThrow();
            case "redemptions":
                return redemptionRepository.findById(id).map(r -> {
                    if (updates.containsKey("status")) r.setStatus((String) updates.get("status"));
                    return redemptionRepository.save(r);
                }).orElseThrow();
            default:
                throw new IllegalArgumentException("Update not supported for table: " + table);
        }
    }

    @DeleteMapping("/{table}/{id}")
    @Transactional
    public ResponseEntity<Void> remove(
            @PathVariable String table,
            @PathVariable String id,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        String t = normalize(table);
        switch (t) {
            case "profiles":
                throw new ProfileAuthorizationService.HttpAccessException(
                        HttpStatus.FORBIDDEN, "Profiles cannot be deleted via generic db endpoint");
            case "posts":
                postLikeRepository.deleteByPostId(id);
                postCommentRepository.deleteByPostId(id);
                postPollVoteRepository.deleteByPostId(id);
                postRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "post_likes":
                postLikeRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "post_comments":
                postCommentRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "post_poll_votes":
                postPollVoteRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "co2_logs":
                co2LogRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "marketplace_listings":
                listingRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "swap_requests":
                swapRequestRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "eco_drives":
                ecoDriveRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "waste_reports":
                wasteReportRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "challenges":
                challengeRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "challenge_completions":
                completionRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "rewards":
                rewardRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "redemptions":
                redemptionRepository.deleteById(id);
                return ResponseEntity.ok().build();
            case "drive_participation":
            case "drive_participations":
                participationRepository.deleteById(id);
                return ResponseEntity.ok().build();
            default:
                return ResponseEntity.ok().build();
        }
    }
}

