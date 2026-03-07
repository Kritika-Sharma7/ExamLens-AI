# 🎓 ExamLens AI

<div align="center">

![ExamLens AI](https://img.shields.io/badge/ExamLens-AI%20Powered-8B5CF6?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript)
![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=for-the-badge&logo=node.js)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql)

**An AI-powered learning platform that transforms how students prepare for exams**

[Demo](https://examlens.ai) · [Documentation](docs/) · [Report Bug](issues/) · [Request Feature](issues/)

</div>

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
   git clone https://github.com/yourusername/examlens-ai.git
   cd examlens-ai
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

## 🎨 Screenshots

<div align="center">
<img src="docs/screenshots/dashboard.png" alt="Dashboard" width="45%">
<img src="docs/screenshots/galaxy.png" alt="Knowledge Galaxy" width="45%">
<img src="docs/screenshots/exam.png" alt="Exam Interface" width="45%">
<img src="docs/screenshots/analytics.png" alt="Analytics" width="45%">
</div>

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

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

---

## 📞 Support

- 📧 Email: support@examlens.ai
- 💬 Discord: [Join our community](https://discord.gg/examlens)
- 📚 Documentation: [docs.examlens.ai](https://docs.examlens.ai)

---

<div align="center">

**Built with ❤️ for students everywhere**

⭐ Star this repository if you found it helpful!

</div>
