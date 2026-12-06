package com.ecovibe.init;

import com.ecovibe.model.*;
import com.ecovibe.repository.*;
import com.ecovibe.util.PasswordUtil;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final ProfileRepository profileRepository;
    private final CampusPointRepository campusPointRepository;
    private final ChallengeRepository challengeRepository;
    private final RewardRepository rewardRepository;
    private final BadgeRepository badgeRepository;
    private final EcoDriveRepository ecoDriveRepository;
    private final MarketplaceListingRepository listingRepository;
    private final PostRepository postRepository;

    public DataInitializer(ProfileRepository profileRepository,
                           CampusPointRepository campusPointRepository,
                           ChallengeRepository challengeRepository,
                           RewardRepository rewardRepository,
                           BadgeRepository badgeRepository,
                           EcoDriveRepository ecoDriveRepository,
                           MarketplaceListingRepository listingRepository,
                           PostRepository postRepository) {
        this.profileRepository = profileRepository;
        this.campusPointRepository = campusPointRepository;
        this.challengeRepository = challengeRepository;
        this.rewardRepository = rewardRepository;
        this.badgeRepository = badgeRepository;
        this.ecoDriveRepository = ecoDriveRepository;
        this.listingRepository = listingRepository;
        this.postRepository = postRepository;
    }

    @Override
    public void run(String... args) {
        seedProfiles();
        seedCampusPoints();
        seedChallenges();
        seedRewards();
        seedBadges();
        seedEcoDrives();
        seedPosts();
    }

    private void seedProfiles() {
        if (profileRepository.count() == 0) {
            Profile student = new Profile();
            student.setId("student-eco-001");
            student.setStudentId("ECO2026");
            student.setName("Eco Student");
            student.setContactEmail("student@ecovibe.campus");
            student.setDepartment("Environmental Science");
            student.setYear(3);
            student.setEcoPoints(120);
            student.setStreak(5);
            student.setRole("student");
            student.setPasswordHash(PasswordUtil.hash("123456"));

            Profile admin = new Profile();
            admin.setId("admin-001");
            admin.setStudentId("ADMIN");
            admin.setName("Campus Admin");
            admin.setContactEmail("admin@ecovibe.campus");
            admin.setDepartment("Sustainability Office");
            admin.setYear(4);
            admin.setEcoPoints(500);
            admin.setStreak(10);
            admin.setRole("admin");
            admin.setPasswordHash(PasswordUtil.hash("123456"));

            profileRepository.saveAll(List.of(student, admin));
        } else {
            profileRepository.findById("student-eco-001").ifPresent(p -> {
                if (p.getPasswordHash() == null || p.getPasswordHash().isBlank()) {
                    p.setPasswordHash(PasswordUtil.hash("123456"));
                    profileRepository.save(p);
                }
            });
            profileRepository.findById("admin-001").ifPresent(p -> {
                if (p.getPasswordHash() == null || p.getPasswordHash().isBlank()) {
                    p.setPasswordHash(PasswordUtil.hash("123456"));
                    profileRepository.save(p);
                }
            });
        }
    }

    private void seedCampusPoints() {
        if (campusPointRepository.count() == 0) {
            campusPointRepository.saveAll(List.of(
                new CampusPoint("Main Library", "Central campus library - open 8 AM to 10 PM", 12.9716, 77.5946, 45.0, 30.0, "book-open"),
                new CampusPoint("Canteen Block", "Main canteen area with food courts", 12.9720, 77.5950, 60.0, 45.0, "utensils"),
                new CampusPoint("Admin Block", "Administrative offices and registration", 12.9712, 77.5942, 30.0, 20.0, "building"),
                new CampusPoint("Main Gate", "Primary entrance and security checkpoint", 12.9708, 77.5940, 15.0, 50.0, "door-open"),
                new CampusPoint("Hostel Complex", "Student residential area", 12.9724, 77.5954, 75.0, 35.0, "home"),
                new CampusPoint("Stationery Shop", "Books and supplies near library", 12.9718, 77.5948, 50.0, 28.0, "pencil"),
                new CampusPoint("Pickup Zone", "Designated exchange & pickup area", 12.9714, 77.5944, 40.0, 55.0, "package")
            ));
        }
    }

    private void seedChallenges() {
        if (challengeRepository.count() == 0) {
            challengeRepository.saveAll(List.of(
                new Challenge("Walk to Class", "Walk instead of using motorized transport today", "daily", 15, "footprints", true),
                new Challenge("Meatless Monday", "Have only vegetarian meals today", "daily", 20, "salad", true),
                new Challenge("Recycle Right", "Properly recycle at least 3 items today", "daily", 10, "recycle", true),
                new Challenge("Power Down", "Reduce screen time by 2 hours today", "daily", 10, "battery-low", true),
                new Challenge("Green Commute Week", "Use only walking or cycling for 5 days", "weekly", 75, "bike", true),
                new Challenge("Zero Waste Challenge", "Produce no non-recyclable waste for a full week", "weekly", 100, "leaf", true)
            ));
        }
    }

    private void seedRewards() {
        List<Reward> defaults = List.of(
            new Reward("Canteen 10% Off", "10% discount on your next canteen meal", 100, "Campus Canteen", "utensils", true),
            new Reward("Free Coffee", "One free coffee at the campus café", 50, "Campus Café", "coffee", true),
            new Reward("Cafeteria Snack Combo", "Free beverage + snack combo at the main cafeteria", 75, "Campus Cafeteria", "utensils", true),
            new Reward("Eco Stationery Kit", "Recycled notebook + bamboo pen set from the campus store", 120, "Campus Stationery", "pen-tool", true),
            new Reward("Stationery Coupon", "₹50 off on stationery purchases", 150, "Campus Store", "pen-tool", true),
            new Reward("Event Pass", "Free entry to the next campus cultural event", 200, "Student Council", "ticket", true),
            new Reward("Plant a Tree", "We plant a tree in your name on campus", 300, "Green Club", "tree-pine", true)
        );
        List<Reward> existing = rewardRepository.findAll();
        java.util.Set<String> existingTitles = existing.stream()
                .map(Reward::getTitle)
                .collect(java.util.stream.Collectors.toSet());
        List<Reward> toAdd = defaults.stream()
                .filter(r -> !existingTitles.contains(r.getTitle()))
                .toList();
        if (!toAdd.isEmpty()) {
            rewardRepository.saveAll(toAdd);
        }
    }

    private void seedBadges() {
        if (badgeRepository.count() == 0) {
            badgeRepository.saveAll(List.of(
                new Badge("First Steps", "Logged your first CO2 entry", "footprints", "first_log"),
                new Badge("Eco Warrior", "Completed 10 challenges", "shield", "10_challenges"),
                new Badge("Green Trader", "Made your first swap on GreenSwap", "repeat", "first_swap"),
                new Badge("Social Butterfly", "Created 5 posts on the feed", "message-circle", "5_posts"),
                new Badge("Point Master", "Earned 500 EcoPoints", "star", "500_points"),
                new Badge("Streak Champion", "Maintained a 7-day activity streak", "flame", "7_streak"),
                new Badge("Tree Hugger", "Redeemed the Plant a Tree reward", "tree-pine", "tree_reward")
            ));
        }
    }

    private void seedEcoDrives() {
        if (ecoDriveRepository.count() == 0) {
            ecoDriveRepository.saveAll(List.of(
                new EcoDrive("Campus Mega Clean-Up Drive", "Join hands to clean up the campus grounds and segregated plastic waste.", "2026-12-05", "Campus Central Ground", "Green Club", "Cleanup", 50, "upcoming", "CLEANUP26"),
                new EcoDrive("Tree Plantation Campaign", "Plant 100 native saplings along the campus boundary corridor.", "2026-12-12", "Sports Complex Perimeter", "Eco Council", "Plantation", 75, "upcoming", "PLANT100"),
                new EcoDrive("E-Waste Recycling Drop-off", "Safely dispose of old electronics, cables, batteries, and chargers.", "2026-12-18", "Tech Block Foyer", "Dept of CS & IT", "Recycling", 40, "upcoming", "EWASTE26")
            ));
        }
    }

    private void seedListings() {
        if (listingRepository.count() == 0) {
            MarketplaceListing l1 = new MarketplaceListing();
            l1.setUserId("student-eco-001");
            l1.setStudentId("ECO2026");
            l1.setType("exchange");
            l1.setTitle("Engineering Mathematics Textbook (4th Ed)");
            l1.setDescription("Clean condition, only lightly highlighted. Willing to exchange for Physics text.");
            l1.setCategory("Books");
            l1.setSubcategory("Textbooks");
            l1.setCondition("Good");
            l1.setPriceType("swap");
            l1.setPriceAmount(0.0);
            l1.setStatus("active");

            MarketplaceListing l2 = new MarketplaceListing();
            l2.setUserId("student-eco-001");
            l2.setStudentId("ECO2026");
            l2.setType("craft");
            l2.setTitle("Upcycled Denim Tote Bag");
            l2.setDescription("Handmade sturdy tote bag crafted from repurposed denim jeans. Perfect for college.");
            l2.setCategory("Crafts");
            l2.setSubcategory("Bags");
            l2.setCondition("New");
            l2.setPriceType("minimal");
            l2.setPriceAmount(120.0);
            l2.setStatus("active");

            listingRepository.saveAll(List.of(l1, l2));
        }
    }

    private void seedPosts() {
        List<Post> existing = postRepository.findAll();
        if (existing.isEmpty()) {
            Post p1 = new Post();
            p1.setUserId("student-eco-001");
            p1.setStudentId("ECO2026");
            p1.setPostType("story");
            p1.setLocation("Campus Quad");
            p1.setContent("Cycled to campus with three hostel friends today instead of taking autos! Let's make Bike Fridays a weekly habit.");
            p1.setTags("🚲 Cycling, 🌍 Climate Action");
            p1.setPointsAwarded(5);

            Post p2 = new Post();
            p2.setUserId("student-eco-001");
            p2.setStudentId("ECO2026");
            p2.setPostType("tip");
            p2.setLocation("Hostel Block");
            p2.setContent("Pro tip: Keep a steel bottle and cloth tote in your backpack — makes skipping single-use cups at the canteen effortless!");
            p2.setTags("♻️ Zero Plastic, 📦 Reuse");
            p2.setPointsAwarded(5);

            postRepository.saveAll(List.of(p1, p2));
            existing = postRepository.findAll();
        }

        long pollCount = existing.stream()
                .filter(p -> "poll".equals(p.getPostType()) && p.getPollQuestion() != null)
                .count();
        if (pollCount < 3) {
            if (pollCount == 0) {
                Post poll1 = new Post();
                poll1.setUserId("admin-001");
                poll1.setStudentId("ADMIN");
                poll1.setPostType("poll");
                poll1.setLocation("Main Canteen");
                poll1.setPollQuestion("Which campus sustainability initiative should we prioritize this month?");
                poll1.setPollOptions(List.of(
                        "Refillable steel bottle stations near lecture halls",
                        "Weekend E-Waste & Textbook Swap Drive",
                        "Compost bins at all hostel & canteen exits",
                        "Car-free Friday mornings across campus"
                ));
                poll1.setPollEndsAt(Instant.now().plus(10, ChronoUnit.DAYS).toString());
                poll1.setContent("Vote below to help shape this month's student sustainability calendar.");
                poll1.setTags("Climate Action, Recycling");
                poll1.setPointsAwarded(5);
                postRepository.save(poll1);
            }

            Post poll2 = new Post();
            poll2.setUserId("admin-001");
            poll2.setStudentId("ADMIN");
            poll2.setPostType("poll");
            poll2.setLocation("Main Canteen");
            poll2.setPollQuestion("How should the Main Canteen cut single-use takeaway packaging?");
            poll2.setPollOptions(List.of(
                    "Refundable steel tiffin deposit system",
                    "Flat discount when bringing your own box",
                    "Switch all parcels to compostable bagasse"
            ));
            poll2.setPollEndsAt(Instant.now().plus(7, ChronoUnit.DAYS).toString());
            poll2.setContent("Canteen committee will review the top-voted option for next semester.");
            poll2.setTags("Reuse, Climate Action");
            poll2.setPointsAwarded(5);

            Post poll3 = new Post();
            poll3.setUserId("student-eco-001");
            poll3.setStudentId("ECO2026");
            poll3.setPostType("poll");
            poll3.setLocation("Campus Quad");
            poll3.setPollQuestion("Where should the next water refill & bottle station be installed?");
            poll3.setPollOptions(List.of(
                    "Outside Main Library",
                    "Hostel Courtyard",
                    "Science & Engineering Block",
                    "Sports Complex Entrance"
            ));
            poll3.setPollEndsAt(Instant.now().plus(14, ChronoUnit.DAYS).toString());
            poll3.setContent("Help pick the highest foot-traffic spot on campus.");
            poll3.setTags("Water Saving, Reuse");
            poll3.setPointsAwarded(5);

            postRepository.saveAll(List.of(poll2, poll3));
        }

        boolean hasProposal = existing.stream().anyMatch(p -> "proposal".equals(p.getPostType()));
        if (!hasProposal) {
            Post proposal = new Post();
            proposal.setUserId("student-eco-001");
            proposal.setStudentId("ECO2026");
            proposal.setPostType("proposal");
            proposal.setLocation("Hostel Block");
            proposal.setContent("Proposal: Install a self-service bicycle air pump and basic repair stand near the hostel gate so more students can cycle to lectures.");
            proposal.setTags("Cycling, Energy Saving");
            proposal.setPointsAwarded(5);
            postRepository.save(proposal);
        }
    }
}

