# ExamLens AI

<div align="center">
<img src="docs/examlens-banner.svg" width="100%" alt="ExamLens AI — intelligent learning and knowledge visualization" />
</div>

`Next.js 14` · `TypeScript` · `Three.js` · `Express` · `PostgreSQL` · `OpenAI`

An AI-powered learning platform designed to help students organize study materials, explore topic relationships and practice with generated mock tests.

[Report an issue](https://github.com/Kritika-Sharma7/ExamLens-AI/issues)

> Project documentation describes the intended features and architecture. End-to-end functionality and deployment have not been independently verified.

---

## ✨ Features

### 📚 **Smart Content Management**
- Upload lecture slides (PDF) and past year question papers
- AI-powered topic extraction and classification
- Organize materials by courses and subjects

### 🧠 **AI-Powered Analysis**
- Automatic topic identification from slides
- Question pattern recognition from PYQs
- Exam trend analysis and predictions
- Difficulty classification of questions

### 📝 **Intelligent Mock Tests**
- Generate realistic mock exams using AI
- Personalized question selection based on weak areas
- Timed exam simulation with progress tracking
- Detailed performance analytics

### 📊 **Visual Analytics**
- **Knowledge Galaxy**: 3D visualization of topic connections
- Performance trends over time
- Topic frequency and importance charts
- Difficulty distribution analysis

### 🎯 **Performance Tracking**
- Track scores and improvement over time
- Identify weak areas and knowledge gaps
- Personalized study recommendations
- Study streak and gamification elements

---

## System Architecture

```mermaid
flowchart TD
    A[Student / Next.js UI] --> B[Express API]
    B --> C[PDF and topic processing]
    B --> D[Mock test services]
    C --> E[OpenAI API]
    D --> E
    B --> F[Prisma / PostgreSQL]
    B --> G[Redis / Bull]
    B --> H[Analytics and topic data]
    H --> I[Three.js Knowledge Galaxy]
```

Conceptual architecture based on the documented design and repository dependencies.

## 🏗️ Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS with custom dark theme
- **Animations**: Framer Motion
- **3D Visualization**: Three.js with @react-three/fiber
- **Charts**: Recharts
- **State Management**: Zustand

### Backend
- **Runtime**: Node.js with Express
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Caching**: Redis
- **Queue**: Bull for background jobs
- **Authentication**: JWT + Passport.js (Google OAuth)
- **AI**: OpenAI GPT-4 API

### DevOps
- Docker & Docker Compose
- GitHub Actions CI/CD
- Vercel (Frontend) / Railway (Backend)

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- OpenAI API key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Kritika-Sharma7/ExamLens-AI.git
   cd ExamLens-AI
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Install dependencies**
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

4. **Set up the database**
   ```bash
   cd backend
   npx prisma migrate dev
   npx prisma generate
   ```

5. **Start development servers**
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm run dev
   
   # Terminal 2 - Frontend
   cd frontend
   npm run dev
   ```

6. **Open the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

### Using Docker

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

---

## 📁 Project Structure

```
examlens-ai/
├── backend/
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Route controllers
│   │   ├── middleware/     # Express middleware
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Utility functions
│   │   ├── validators/     # Request validation
│   │   └── jobs/           # Background job processors
│   ├── prisma/
│   │   └── schema.prisma   # Database schema
│   └── Dockerfile
│
├── frontend/
│   ├── app/                # Next.js App Router pages
│   │   ├── auth/           # Authentication pages
│   │   ├── dashboard/      # Main dashboard
│   │   ├── courses/        # Course management
│   │   ├── mock-tests/     # Mock test feature
│   │   └── analytics/      # Analytics & visualizations
│   ├── components/
│   │   ├── ui/             # Reusable UI components
│   │   ├── layout/         # Layout components
│   │   ├── charts/         # Recharts components
│   │   └── three/          # Three.js components
│   ├── lib/
│   │   ├── api.ts          # API client
│   │   └── stores/         # Zustand stores
│   └── Dockerfile
│
├── docker-compose.yml
└── README.md
```

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| POST | `/api/auth/refresh` | Refresh access token |
| GET | `/api/auth/google` | Google OAuth login |
| POST | `/api/auth/logout` | Logout user |

### Courses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/courses` | Get all courses |
| POST | `/api/courses` | Create course |
| GET | `/api/courses/:id` | Get course details |
| PUT | `/api/courses/:id` | Update course |
| DELETE | `/api/courses/:id` | Delete course |

### Slides
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/courses/:id/slides` | Upload slide |
| GET | `/api/courses/:id/slides` | Get slides |
| POST | `/api/slides/:id/process` | Process slide with AI |

### Mock Tests
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/mock-tests/generate` | Generate mock test |
| GET | `/api/mock-tests` | Get all mock tests |
| POST | `/api/mock-tests/:id/attempt` | Start attempt |
| POST | `/api/attempts/:id/submit` | Submit attempt |

---

## Project Demonstration

The planned showcase includes the dashboard, Knowledge Galaxy, exam interface and analytics. Authentic screenshots will be added after a working local demonstration is captured.

---

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection URL | ✅ |
| `REDIS_URL` | Redis connection URL | ✅ |
| `JWT_SECRET` | JWT signing secret | ✅ |
| `JWT_REFRESH_SECRET` | JWT refresh token secret | ✅ |
| `OPENAI_API_KEY` | OpenAI API key | ✅ |
| `FRONTEND_URL` | Frontend URL for CORS | ✅ |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | ❌ |
| `GOOGLE_CLIENT_SECRET` | Google OAuth secret | ❌ |

### Cloud Database Setup (Recommended)

For easier setup and deployment, we recommend using cloud databases:

#### PostgreSQL with Neon (Free Tier)
1. Sign up at [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string to `DATABASE_URL`

```env
DATABASE_URL="postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"
```

#### Redis with Upstash (Free Tier)
1. Sign up at [upstash.com](https://upstash.com)
2. Create a new Redis database
3. Copy the Redis URL to `REDIS_URL`

```env
REDIS_URL="rediss://default:xxx@xxx.upstash.io:6379"
```

### OpenAI Configuration

The application uses GPT-4 for:
- Topic extraction from slides
- Question generation for mock tests
- Content summarization
- Difficulty classification

Ensure you have sufficient OpenAI API credits for production use.

---

## License

No license file is currently included in this repository.

## Feedback

[Open a GitHub issue](https://github.com/Kritika-Sharma7/ExamLens-AI/issues) for questions or suggestions.

---

<div align="center"><sub>KS / DIGITAL LAB · DESIGNED TO LEARN. BUILT TO CREATE.</sub></div>
