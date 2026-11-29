# EcoVibe 2.0 — Campus Sustainability Platform 🌱

EcoVibe 2.0 is an end-to-end full-stack campus sustainability platform empowering students and institutions to track carbon footprints, trade pre-loved items, report campus issues, participate in eco drives, and earn rewards for sustainable choices.

---

## 🏗️ Architecture

- **Frontend**: React 19, Vite, Tailwind CSS, Lucide Icons, Recharts, Framer Motion
- **Backend**: Spring Boot 3.3.5, Java 17, Spring Data JPA, H2 In-Memory / File Database (PostgreSQL compatible), Spring Web REST API
- **Direct Access**: Authentication requirements have been bypassed so all campus features (Dashboard, CO2 Tracking, GreenSwap, Waste Reporting, Eco Drives, Social Feed, Challenges, Rewards, Profile, Admin) are immediately accessible without login friction.

---

## 🚀 Getting Started

### 1. Start the Spring Boot Backend
Ensure Java 17+ is installed on your system.

```bash
cd backend
chmod +x run-backend.sh
./run-backend.sh
```

Or using Maven directly:
```bash
cd backend
mvn spring-boot:run
```

- **Backend API**: `http://localhost:8080/api`
- **H2 Web Console**: `http://localhost:8080/h2-console`
  - JDBC URL: `jdbc:h2:file:./data/ecovibedb`
  - User: `sa` | Password: *(blank)*

*Note: On first startup, the backend automatically seeds campus points, challenges, rewards, badges, demo profiles, and sample eco drives.*

---

### 2. Start the Frontend
From the root directory:

```bash
npm install
npm run dev
```

The application will be live at: **`http://localhost:5173`**

---

## 📡 REST API Endpoints

| Category | Endpoint | Methods |
|---|---|---|
| **Profiles** | `/api/profiles` | `GET`, `POST`, `PUT` |
| **CO2 Tracking** | `/api/co2-logs` | `GET`, `POST`, `DELETE` |
| **GreenSwap Marketplace** | `/api/marketplace-listings` | `GET`, `POST`, `PUT`, `DELETE` |
| **Swap Requests** | `/api/swap-requests` | `GET`, `POST`, `PUT`, `DELETE` |
| **Waste & Lab Reports** | `/api/waste-reports` | `GET`, `POST`, `PUT` |
| **Eco Drives** | `/api/eco-drives` | `GET`, `POST`, `DELETE` |
| **Drive Participation** | `/api/drive-participations` | `GET`, `POST` |
| **Social Feed** | `/api/posts`, `/api/post-likes`, `/api/post-comments` | `GET`, `POST`, `DELETE` |
| **Challenges** | `/api/challenges`, `/api/challenge-completions` | `GET`, `POST`, `PUT` |
| **Rewards & Redemptions** | `/api/rewards`, `/api/redemptions` | `GET`, `POST` |
| **Badges** | `/api/badges`, `/api/user-badges` | `GET`, `POST` |
| **Campus Points** | `/api/campus-points` | `GET`, `POST` |
| **File / Photo Upload** | `/api/upload` | `POST` (multipart/form-data) |
| **Unified Database REST** | `/api/db/{table}` | `GET`, `POST`, `PUT`, `DELETE` |

---

## 📂 Project Structure

```
EcoVibe2.0/
├── backend/                        # Spring Boot 3 + Java 17 Backend
│   ├── pom.xml                     # Maven dependencies & plugins
│   ├── run-backend.sh              # One-click startup script
│   ├── schema.sql                  # Database schema reference
│   └── src/main/
│       ├── java/com/ecovibe/
│       │   ├── config/             # CORS and WebMvc static resource config
│       │   ├── controller/         # REST Controllers & Generic DB handler
│       │   ├── model/              # JPA Entities (snake_case JSON mapped)
│       │   ├── repository/         # Spring Data JPA Repositories
│       │   └── init/               # DataInitializer with auto-seed logic
│       └── resources/
│           └── application.properties # H2 / PostgreSQL configuration
├── src/                            # React 19 Frontend
│   ├── components/                 # UI Components (Navbar, Sidebar, Modal, Layout, etc.)
│   ├── contexts/                   # AuthContext (frictionless mode, active profile)
│   ├── hooks/                      # Custom hooks (AI predictions, stats)
│   ├── lib/                        # API client, db layer, carbon calculator
│   └── pages/                      # Dashboard, GreenSwap, CO2Tracking, Feed, Admin, etc.
├── .env                            # Environment configuration (VITE_API_URL)
└── package.json                    # Frontend dependencies
```

