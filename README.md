# ⚡ TaskFlow — Team Task Manager

A full-stack team task management app with role-based access control, project management, and real-time dashboard.

---

## 🏗️ Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite + React Router |
| Backend | Node.js + Express |
| Database | PostgreSQL via Prisma ORM |
| Auth | JWT (JSON Web Tokens) |
| Deployment | Railway |

---

## ✨ Features

- **Auth**: Signup/Login with JWT. First registered user becomes Admin.
- **Projects**: Create, edit, delete projects. Invite members by email.
- **Kanban Board**: Drag-free board view across TODO → IN_PROGRESS → IN_REVIEW → DONE.
- **Tasks**: Create/edit/delete tasks with title, description, priority, status, due date, assignee.
- **My Tasks**: Filtered view of tasks assigned to the logged-in user with inline status updates.
- **Dashboard**: Stats summary, project progress bars, recent activity.
- **RBAC**: Global roles (Admin/Member) + project-level roles (Admin/Member).
- **Admin Panel**: Manage all users and toggle roles.

---

## 📁 Project Structure

```
taskflow/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma       # Database schema
│   ├── src/
│   │   ├── middleware/
│   │   │   └── auth.js         # JWT + RBAC middleware
│   │   ├── routes/
│   │   │   ├── auth.js         # /api/auth/*
│   │   │   ├── projects.js     # /api/projects/*
│   │   │   ├── tasks.js        # /api/tasks/*
│   │   │   ├── dashboard.js    # /api/dashboard
│   │   │   └── users.js        # /api/users/*
│   │   ├── utils/
│   │   │   └── seed.js         # Demo data seed
│   │   └── index.js            # Express app entry
│   ├── .env.example
│   ├── package.json
│   └── railway.toml
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Layout.jsx       # Sidebar + navigation
    │   │   └── TaskModal.jsx    # Create/edit task modal
    │   ├── context/
    │   │   ├── AuthContext.jsx  # User auth state
    │   │   └── ToastContext.jsx # Toast notifications
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   ├── DashboardPage.jsx
    │   │   ├── ProjectsPage.jsx
    │   │   ├── ProjectDetailPage.jsx
    │   │   ├── TasksPage.jsx
    │   │   └── UsersPage.jsx
    │   ├── utils/
    │   │   └── api.js           # Fetch wrapper
    │   ├── styles/
    │   │   └── index.css
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    ├── package.json
    ├── railway.toml
    └── vite.config.js
```

---

## 🚀 Local Development

### Prerequisites
- Node.js 18+
- PostgreSQL database (local or cloud)

### 1. Clone and setup backend

```bash
cd taskflow/backend
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET
npm install
npx prisma db push        # Create tables
npm run db:seed           # Optional: add demo data
npm run dev               # Start on port 5000
```

### 2. Setup frontend

```bash
cd taskflow/frontend
cp .env.example .env
# Edit VITE_API_URL if needed (default: /api via proxy)
npm install
npm run dev               # Start on port 5173
```

### Demo Credentials (after seeding)
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@taskflow.com | admin123 |
| Member | alice@taskflow.com | member123 |

---

## 🌐 Deployment on Railway

### Step 1 — Create Railway account
Go to [railway.app](https://railway.app) and sign up.

### Step 2 — Add PostgreSQL
1. Create new project → **Add Service** → **Database** → **PostgreSQL**
2. Copy the `DATABASE_URL` from the database's Variables tab.

### Step 3 — Deploy Backend
1. **Add Service** → **GitHub Repo** → select your repo
2. Set **Root Directory** to `backend`
3. Add environment variables:
   ```
   DATABASE_URL=<from step 2>
   JWT_SECRET=<your-random-secret-min-32-chars>
   JWT_EXPIRES_IN=7d
   FRONTEND_URL=https://<your-frontend>.railway.app
   NODE_ENV=production
   ```
4. After first deploy, run the migration:
   - Go to service → **Deploy** tab → **Run Command**: `npx prisma migrate deploy`
   - Or use: `npx prisma db push`

### Step 4 — Deploy Frontend
1. **Add Service** → **GitHub Repo** → select same repo
2. Set **Root Directory** to `frontend`
3. Add environment variable:
   ```
   VITE_API_URL=https://<your-backend>.railway.app/api
   ```
4. Railway will auto-detect Vite and build it.

### Step 5 — Verify
- Visit your frontend Railway URL
- Register an account (first user = Admin)
- Create a project and assign tasks!

---

## 📡 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Projects
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/projects` | ✓ | List user's projects |
| POST | `/api/projects` | ✓ | Create project |
| GET | `/api/projects/:id` | ✓ | Get project with tasks |
| PUT | `/api/projects/:id` | Admin | Update project |
| DELETE | `/api/projects/:id` | Owner | Delete project |
| POST | `/api/projects/:id/members` | Admin | Add member |
| DELETE | `/api/projects/:id/members/:userId` | Admin | Remove member |
| PATCH | `/api/projects/:id/members/:userId/role` | Admin | Change member role |

### Tasks
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/tasks` | ✓ | List tasks (filters: projectId, status, priority, assigneeId, overdue) |
| POST | `/api/tasks` | Member | Create task |
| GET | `/api/tasks/:id` | Member | Get task |
| PUT | `/api/tasks/:id` | Member | Update task |
| DELETE | `/api/tasks/:id` | Creator/Admin | Delete task |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | Summary stats, my tasks, project progress |

### Users (Admin only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| PATCH | `/api/users/:id/role` | Change user role |

---

## 🔐 Role-Based Access Control

### Global Roles
- **Admin**: Full system access, user management, all projects
- **Member**: Access only to their projects

### Project Roles
- **Owner**: Can delete project, manage all members
- **Project Admin**: Can add/remove members, edit project, create/delete tasks
- **Member**: Can create tasks, update own task status

### Rules
- First registered user becomes global Admin
- Project creator automatically becomes Project Admin
- Only Project Owner can delete the project
- Members can only delete tasks they created
- Admins can delete any task

---

## 🗄️ Database Schema

```
User          ─┬── ownedProjects (1:N)
               ├── projectMembers (M:N via ProjectMember)
               ├── assignedTasks (1:N)
               └── createdTasks (1:N)

Project       ─┬── owner (N:1 User)
               ├── members (M:N via ProjectMember)
               └── tasks (1:N)

ProjectMember  ── role: ADMIN | MEMBER

Task          ─┬── project (N:1)
               ├── assignee (N:1 User, optional)
               └── creator (N:1 User)
               └── status: TODO | IN_PROGRESS | IN_REVIEW | DONE
               └── priority: LOW | MEDIUM | HIGH | URGENT
```
