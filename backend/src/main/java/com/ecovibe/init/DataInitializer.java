package com.ecovibe.init;

import com.ecovibe.model.*;
import com.ecovibe.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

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
        seedListings();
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

            profileRepository.saveAll(List.of(student, admin));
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
        if (rewardRepository.count() == 0) {
            rewardRepository.saveAll(List.of(
                new Reward("Canteen 10% Off", "10% discount on your next canteen meal", 100, "Campus Canteen", "utensils", true),
                new Reward("Free Coffee", "One free coffee at the campus café", 50, "Campus Café", "coffee", true),
                new Reward("Stationery Coupon", "₹50 off on stationery purchases", 150, "Campus Store", "pen-tool", true),
                new Reward("Event Pass", "Free entry to the next campus cultural event", 200, "Student Council", "ticket", true),
                new Reward("Plant a Tree", "We plant a tree in your name on campus", 300, "Green Club", "tree-pine", true)
            ));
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
        if (postRepository.count() == 0) {
            Post p1 = new Post();
            p1.setUserId("student-eco-001");
            p1.setStudentId("ECO2026");
            p1.setContent("Biked to college today instead of taking the auto! Saved 1.8kg CO2 and earned EcoPoints 🚲🌿");
            p1.setTags("🚲 Cycling, 🌍 Climate Action");
            p1.setPointsAwarded(5);

            Post p2 = new Post();
            p2.setUserId("student-eco-001");
            p2.setStudentId("ECO2026");
            p2.setContent("Planted a new jade plant in the hostel balcony today! Every little green corner matters 🌱");
            p2.setTags("🌱 Tree Planting, ⚡ Energy Saving");
            p2.setPointsAwarded(5);

            postRepository.saveAll(List.of(p1, p2));
        }
    }
}

