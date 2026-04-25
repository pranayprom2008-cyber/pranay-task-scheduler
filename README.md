# ⚡ Smart Task Scheduler

An intelligent full-stack task management application with smart scheduling, productivity insights, calendar views, and a modern dark-mode UI.

![Tech Stack](https://img.shields.io/badge/Node.js-Express-green) ![MongoDB](https://img.shields.io/badge/Database-MongoDB-brightgreen) ![JWT](https://img.shields.io/badge/Auth-JWT-blue)

## 🏗 Architecture

```
smart-task-scheduler/
├── backend/
│   ├── config/db.js          # MongoDB connection
│   ├── middleware/auth.js     # JWT authentication middleware
│   ├── models/
│   │   ├── User.js            # User schema (name, email, hashed password, preferences)
│   │   └── Task.js            # Task schema (title, priority, status, deadline, tags, etc.)
│   ├── routes/
│   │   ├── auth.js            # POST /register, /login
│   │   ├── tasks.js           # Full CRUD + filtering + calendar + schedule + stats
│   │   └── users.js           # GET/PUT /me (profile & preferences)
│   ├── utils/scheduler.js     # Smart scheduling engine & productivity analytics
│   ├── server.js              # Express entry point
│   ├── seed.js                # Sample data seeder
│   ├── package.json
│   └── .env
├── frontend/
│   ├── index.html             # Single-page application
│   ├── css/styles.css         # Design system (dark/light themes, glassmorphism)
│   └── js/
│       ├── api.js             # HTTP client with JWT token management
│       └── app.js             # SPA controller (routing, views, charts)
└── README.md
```

## 🚀 Setup Instructions

### Prerequisites
- **Node.js** v18+ — [Download](https://nodejs.org/)
- **MongoDB** (one of the following):
  - Local: [Install MongoDB Community](https://www.mongodb.com/try/download/community)
  - Cloud (free): [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)

### Installation

```bash
# 1. Navigate to the backend directory
cd smart-task-scheduler/backend

# 2. Install dependencies
npm install

# 3. Configure environment (edit .env file)
#    - Set MONGODB_URI to your MongoDB connection string
#    - Set JWT_SECRET to a secure random string

# 4. (Optional) Seed sample data
npm run seed

# 5. Start the server
npm run dev
```

The application will be available at **http://localhost:5000**

### Environment Variables (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/smart-task-scheduler` |
| `JWT_SECRET` | Secret key for JWT tokens | (change this in production!) |

### Sample Login Credentials (after seeding)
- **Email:** `alex@example.com`
- **Password:** `password123`

## ✨ Features

### Core Task Management
- Create, edit, delete tasks with rich fields
- Task fields: title, description, priority, deadline, category, tags
- Task statuses: pending, in-progress, completed
- Search & filter by status, priority, and keywords
- One-click task completion toggle

### 🧠 Smart Scheduling (Key Feature)
The rule-based scheduling engine automatically suggests optimal daily schedules:
- **Priority scoring:** Urgent tasks score highest
- **Deadline awareness:** Closer deadlines boost priority score
- **In-progress bonus:** Continue what you started
- **Overload prevention:** Respects max tasks per day limit
- **Work hours:** Schedules within user's preferred work window
- **Break time:** 15-minute breaks between tasks

### 📊 Dashboard & Analytics
- Total/completed/in-progress/overdue task counts
- Weekly activity bar chart
- Priority distribution doughnut chart
- Category breakdown chart
- Completion rate percentage
- On-time completion rate
- Productivity streak tracker

### 📅 Calendar View
- Monthly calendar with task indicators
- Color-coded by priority
- Navigate between months
- "Today" quick navigation

### 👤 User System
- JWT-based registration & login
- User profile with name editing
- Configurable preferences:
  - Work start/end hours
  - Max tasks per day
  - Dark/light mode toggle

### 🎨 UI/UX
- Premium dark theme with glassmorphism
- Light mode toggle
- Responsive design (mobile + desktop)
- Sidebar navigation
- Smooth animations and hover effects
- Toast notifications
- Modal forms for task CRUD
- Chart.js data visualizations

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login, get JWT token |

### Tasks (requires JWT)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks` | List tasks (with filters) |
| GET | `/api/tasks/:id` | Get single task |
| POST | `/api/tasks` | Create task |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |
| GET | `/api/tasks/stats` | Productivity statistics |
| GET | `/api/tasks/schedule` | Smart schedule suggestion |
| GET | `/api/tasks/calendar` | Tasks grouped by date |
| PUT | `/api/tasks/reorder/batch` | Reorder tasks (drag-drop) |

### Users (requires JWT)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/me` | Get profile |
| PUT | `/api/users/me` | Update profile/preferences |

### Query Parameters for GET /api/tasks
- `status` — Filter by status (pending, in-progress, completed)
- `priority` — Filter by priority (low, medium, high, urgent)
- `category` — Filter by category
- `search` — Full-text search in title/description
- `tags` — Comma-separated tag filter
- `startDate` / `endDate` — Date range filter

## 🧪 Database Schema

### Users Collection
```json
{
  "name": "Alex Johnson",
  "email": "alex@example.com",
  "password": "$2a$12$...(hashed)",
  "preferences": {
    "workStartHour": 9,
    "workEndHour": 17,
    "darkMode": true,
    "maxTasksPerDay": 8
  }
}
```

### Tasks Collection
```json
{
  "userId": "ObjectId",
  "title": "Fix Authentication Bug",
  "description": "Users getting logged out...",
  "priority": "urgent",
  "status": "pending",
  "category": "Development",
  "tags": ["bug", "auth", "critical"],
  "deadline": "2026-04-27T00:00:00Z",
  "estimatedDuration": 60,
  "scheduledDate": null,
  "completedAt": null,
  "order": 0
}
```

## 🔮 Future Improvements
- **ML-based scheduling:** Train a model on user patterns for better suggestions
- **Drag-and-drop Kanban board:** Visual task management
- **Email/push notifications:** Deadline reminders
- **Team collaboration:** Shared projects and task assignments
- **Recurring tasks:** Daily/weekly/monthly repeats
- **Time tracking:** Built-in Pomodoro timer
- **File attachments:** Documents and images on tasks
- **Export/import:** CSV and JSON data portability
- **Mobile app:** React Native companion app
- **Integrations:** Google Calendar, Slack, GitHub

## 📝 License
MIT
