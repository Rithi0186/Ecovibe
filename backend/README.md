# EcoVibe 2.0 - Spring Boot Backend

## Overview
This is the Spring Boot 3 + Java 17 REST API backend for the **EcoVibe 2.0 Campus Sustainability Platform**.

## Tech Stack
- **Framework**: Spring Boot 3.3.5
- **Language**: Java 17
- **Database**: H2 (In-Memory / File-based persistence) & compatible with PostgreSQL
- **ORM**: Spring Data JPA / Hibernate
- **REST APIs**: Unified endpoints for Profiles, CO2 Logs, GreenSwap, Waste Reports, Eco Drives, Social Feed, Challenges, Rewards, Badges, and File Upload.

## Quick Start

### 1. Run the Backend
From the `backend/` directory:
```bash
chmod +x run-backend.sh
./run-backend.sh
```
Or with Maven directly:
```bash
mvn spring-boot:run
```

The server will start on: **`http://localhost:8080`**

### 2. Available Endpoints
- **H2 Web Console**: `http://localhost:8080/h2-console`
  - JDBC URL: `jdbc:h2:file:./data/ecovibedb`
  - Username: `sa`
  - Password: *(empty)*
- **Profiles**: `GET /api/profiles`, `GET /api/profiles/{id}`, `PUT /api/profiles/{id}`
- **CO2 Logs**: `GET /api/co2-logs?user_id=...`, `POST /api/co2-logs`
- **Marketplace Listings**: `GET /api/marketplace-listings`, `POST /api/marketplace-listings`
- **Swap Requests**: `GET /api/swap-requests`, `POST /api/swap-requests`
- **Waste Reports**: `GET /api/waste-reports`, `POST /api/waste-reports`, `PUT /api/waste-reports/{id}`
- **Eco Drives**: `GET /api/eco-drives`, `POST /api/eco-drives`
- **Drive Participations**: `GET /api/drive-participations`, `POST /api/drive-participations`
- **Social Feed**: `GET /api/posts`, `POST /api/posts`, `GET /api/post-likes`, `GET /api/post-comments`
- **Challenges**: `GET /api/challenges`, `GET /api/challenge-completions`, `POST /api/challenge-completions`
- **Rewards**: `GET /api/rewards`, `GET /api/redemptions`, `POST /api/redemptions`
- **Badges**: `GET /api/badges`, `GET /api/user-badges`
- **Campus Points**: `GET /api/campus-points`
- **File Upload**: `POST /api/upload` (multipart/form-data)
- **Generic DB REST**: `GET /api/db/{table}`, `POST /api/db/{table}`, `PUT /api/db/{table}/{id}`, `DELETE /api/db/{table}/{id}`

### 3. Database Seeding
On startup, `DataInitializer.java` automatically seeds:
- Default student and admin profiles
- Campus landmark points
- Daily and weekly eco challenges
- Eco rewards and coupons
- Gamification badges
- Sample upcoming eco drives
- Sample marketplace listings and community posts

