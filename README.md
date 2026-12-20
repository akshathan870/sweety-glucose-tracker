# Sweety – Blood Glucose Tracker

React + Node/Express + PostgreSQL app to record up to 4 daily glucose readings and view daily, month-to-date and previous-month reports.

## Prerequisites
Node.js 20+, PostgreSQL 14+

## Install
    cd server && npm install
    cd ../client && npm install

## Database setup
    psql -U postgres -c "CREATE DATABASE sweety_db;"
    psql -U postgres -d sweety_db -f server/schema.sql

## Environment
    cd server
    copy .env.example .env     (then edit DB_PASSWORD and JWT_SECRET)

## Run
    cd server && npm run dev      # API on http://localhost:5000
    cd client && npm run dev      # UI on http://localhost:5173

## Seed demo data
    cd server && npm run seed
Demo login: demo@sweety.com / Demo1234

## Tests
No automated tests yet (see "With more time").

## API
POST /api/auth/register, POST /api/auth/login
GET/POST /api/readings, PUT/DELETE /api/readings/:id
GET /api/reports/daily | month-to-date | monthly?date=YYYY-MM-DD

## Screenshots
See the `screenshots/` folder.

## Notes
**Assumptions**
- "Previous month" is the whole calendar month before the selected date's month.
- Dates are plain DATE values; "today" uses the server's local time.
- With only four slots, the unique-slot rule means the 4-per-day limit acts as a backstop. Both are enforced in the API, and the slot rule also in the database.
- Future dates are rejected by the server; the date picker also blocks them in the UI.
- JWT is stored in localStorage for simplicity.

**With more time**
- Automated backend tests and React Testing Library tests
- Pagination, charts, Docker compose
- Rate limiting, refresh tokens, httpOnly cookies

- Screenshots are in the screenshots/ folder.