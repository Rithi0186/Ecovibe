# EcoVibe 2.0 - Campus Sustainability Platform

## Architecture Overview

EcoVibe 2.0 is built with:
- **Frontend**: React 19 + Vite + Tailwind CSS + Lucide Icons + Recharts
- **Backend**: Spring Boot 3 + Java 17 + Spring Data JPA + H2 / PostgreSQL + Spring Web REST API
- **Direct Access**: Authentication requirements have been bypassed so all campus sustainability features (Dashboard, CO2 Tracking, GreenSwap, Waste Reporting, Eco Drives, Social Feed, Challenges, Rewards, Profile, Admin) are immediately accessible.

## Backend Endpoints (`/api/...`)

- `/api/profiles` - Student and Admin profiles
- `/api/co2-logs` - Carbon footprint activity logs
- `/api/marketplace-listings` - GreenSwap marketplace items
- `/api/swap-requests` - Item swap / purchase requests
- `/api/waste-reports` - Campus issue / waste / lab equipment reports
- `/api/eco-drives` - Campus sustainability events & cleanup drives
- `/api/drive-participations` - Event RSVP & participation records
- `/api/posts` - Community feed posts, likes, and comments
- `/api/challenges` - Daily and weekly eco challenges
- `/api/challenge-completions` - Challenge submissions and status
- `/api/rewards` - Eco rewards and coupons
- `/api/redemptions` - Redeemed rewards and QR codes
- `/api/badges` & `/api/user-badges` - Gamification badges
- `/api/campus-points` - Map locations and campus points
- `/api/upload` - Photo & file upload endpoint
