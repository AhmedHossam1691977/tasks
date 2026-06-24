# Project & Task Management API

A RESTful API for a Project & Task Management System built with Node.js, Express, TypeScript, and Prisma (PostgreSQL). It includes JWT authentication, role-based access control, input validation, and layered architecture.

## Tech Stack

- **Runtime:** Node.js (v18+)
- **Framework:** Express.js
- **Language:** TypeScript
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Auth:** JWT (JSON Web Tokens)
- **Validation:** Joi
- **Password hashing:** bcrypt
- **API Docs:** OpenAPI (`openapi.yml`)

## Features

- **Auth:** register, login (JWT), change/forget/reset password, logout
- **Users:** CRUD + role-based access (Admin / Member)
- **Projects:** create, list (pagination), get, update, delete (per authenticated user)
- **Tasks:** create under a project, list by project, get, update (status), delete, filter by status/priority
- Layered architecture (routes → controllers → models)
- Centralized error handling with proper HTTP status codes
- Input validation on all endpoints

## Project Structure

```
src/
  middleware/      # validation, global error handler, helpers
  modules/
    auth/          # auth controller, routes, validation
    user/          # user controller, routes, validation
    project/       # project controller, routes, validation
    task/          # task controller, routes, validation
    bootstrap.ts   # mounts all routers
  service/         # email service
  utils/           # AppError, response formatter
database/
  databaseConnection.ts
prisma/
  schema.prisma    # data models
  seed.ts          # seed data (admin + users + projects + tasks)
```

## Getting Started

### 1. Clone & install

```bash
git clone https://github.com/AhmedHossam1691977/tasks.git
cd tasks
npm install
```

### 2. Environment

Create a `.env` file based on `.env.example`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB_NAME?schema=public"
PORT=3000
NODE_ENV=development
JWT_KEY=your_jwt_secret_key
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_email_app_password
```

### 3. Database setup

```bash
npx prisma generate
npx prisma db push
npm run seed
```

Seeded accounts (default password: `12345678`):

- `admin@electropi.com` (ADMIN)
- `ahmed.member@electropi.com` (MEMBER)
- `sara.member@electropi.com` (MEMBER)

### 4. Run

```bash
npm run dev
```

Server runs on `http://localhost:3000`.

## API Documentation

The full OpenAPI specification is in [`openapi.yml`](./openapi.yml). You can import it directly into Postman or Swagger UI.

### Base URL

```
http://localhost:3000/api/v1
```

### Main Endpoints

| Method | Endpoint | Description | Auth |
| ------ | -------- | ----------- | ---- |
| POST | `/auth/signup` | Register a user | Public |
| POST | `/auth/signin` | Login, returns JWT | Public |
| PATCH | `/auth/change-password` | Change password | Bearer |
| GET | `/users` | List users | Admin |
| POST | `/projects` | Create project | Bearer |
| GET | `/projects` | List user projects (pagination) | Bearer |
| GET | `/projects/:id` | Get project | Bearer |
| PATCH | `/projects/:id` | Update project | Bearer |
| DELETE | `/projects/:id` | Delete project | Bearer |
| POST | `/tasks` | Create task under project | Bearer |
| GET | `/tasks/project/:projectId` | List tasks (filter by status/priority) | Bearer |
| GET | `/tasks/:id` | Get task | Bearer |
| PATCH | `/tasks/:id` | Update task | Bearer |
| DELETE | `/tasks/:id` | Delete task | Bearer |

### Authentication

All protected endpoints require an `Authorization` header:

```
Authorization: Bearer <your_jwt_token>
```

## Scripts

| Script | Description |
| ------ | ----------- |
| `npm run dev` | Start dev server (watch mode) |
| `npm run build` | Compile TypeScript |
| `npm start` | Run compiled server |
| `npm run seed` | Seed the database |

## Notes

- Passwords are hashed with bcrypt.
- JWT is used for stateless authentication.
- Role-based access control via `allowedTo()` middleware.
- The `.env` file is git-ignored; use `.env.example` as a template.
