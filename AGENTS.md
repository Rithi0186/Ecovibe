# EcoVibe 2.0 - Campus Sustainability Platform

## Architecture Overview

EcoVibe 2.0 is a full-stack campus sustainability web application built with:
- **Frontend**: React 19 + Vite + Tailwind CSS + Lucide Icons + Recharts + `jsQR`
- **Backend**: Spring Boot 3 + Java 17 + Spring Data JPA + MySQL + Spring Web REST API
- **Authentication & Routes**: Salted SHA-256 authentication (`/api/auth/signup`, `/api/auth/login`, `/api/auth/reset-password`, `/api/auth/me`) protecting student routes (`/dashboard`, `/greenswap`, `/eco-drives`, `/challenges`, `/rewards`, `/feed`, `/complaints`, `/profile`) and admin routes (`/admin/dashboard`), with a browser-local fallback store when deployed statically without a live backend.

## Backend Endpoints (`/api/...`)

- `/api/auth/*` - Signup, Login, Password Reset, and Session Check (`AuthController`)
- `/api/profiles` & `/api/profiles/reset-leaderboard` - Student and Admin profiles & leaderboard reset
- `/api/marketplace-listings` & `/api/swap-requests` - GreenSwap marketplace items and swap requests
- `/api/waste-reports` - Campus waste, maintenance, WiFi, and lab equipment reports
- `/api/eco-drives` & `/api/drive-participations` - Campus sustainability events and QR attendance
- `/api/posts`, `/api/post-likes`, `/api/post-comments`, `/api/post-poll-votes` - Community polls, proposals, upvotes, comments, and photo updates
- `/api/challenges` & `/api/challenge-completions` - Daily/weekly eco challenges and photo proof approvals
- `/api/rewards` & `/api/redemptions` - EcoPoints rewards and scannable QR vouchers
- `/api/badges` & `/api/user-badges` - Gamification badges
- `/api/upload` - Multipart photo upload endpoint
