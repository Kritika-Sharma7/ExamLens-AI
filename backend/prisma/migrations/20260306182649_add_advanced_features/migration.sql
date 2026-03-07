-- CreateEnum
CREATE TYPE "PYQQuestionCategory" AS ENUM ('MCQ', 'CONCEPTUAL', 'NUMERICAL', 'DERIVATION', 'CASE_STUDY', 'DIAGRAM', 'SHORT_ANSWER', 'LONG_ANSWER');

-- CreateEnum
CREATE TYPE "EmbeddingSource" AS ENUM ('SLIDE', 'PYQ', 'TOPIC');

-- CreateEnum
CREATE TYPE "MessageRole" AS ENUM ('USER', 'ASSISTANT', 'SYSTEM');

-- CreateEnum
CREATE TYPE "RevisionMode" AS ENUM ('QUICK_5', 'MEDIUM_10', 'DEEP_30');

-- DropIndex
DROP INDEX "JobQueue_status_idx";

-- AlterTable
ALTER TABLE "MockTest" ADD COLUMN     "isAdaptive" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "targetDifficulty" "Difficulty" NOT NULL DEFAULT 'MEDIUM';

-- AlterTable
ALTER TABLE "PYQQuestion" ADD COLUMN     "questionCategory" "PYQQuestionCategory" NOT NULL DEFAULT 'CONCEPTUAL';

-- AlterTable
ALTER TABLE "QuestionResponse" ADD COLUMN     "aiEvaluation" JSONB,
ADD COLUMN     "timeSpent" INTEGER;

-- CreateTable
CREATE TABLE "KnowledgeGraph" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "nodes" JSONB NOT NULL,
    "edges" JSONB NOT NULL,
    "metadata" JSONB,
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeGraph_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentEmbedding" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "sourceType" "EmbeddingSource" NOT NULL,
    "sourceId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "embedding" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentEmbedding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "courseId" TEXT,
    "title" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatMessage" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "role" "MessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "sources" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SlideExplanation" (
    "id" TEXT NOT NULL,
    "slideId" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "explanation" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SlideExplanation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PYQAnalysis" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "totalQuestions" INTEGER NOT NULL DEFAULT 0,
    "topicFrequency" JSONB NOT NULL,
    "questionTypeDistribution" JSONB NOT NULL,
    "marksWeightage" JSONB NOT NULL,
    "difficultyDistribution" JSONB NOT NULL,
    "yearWiseTrends" JSONB,
    "predictions" JSONB,
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PYQAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamReadiness" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "readinessScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "topicMastery" JSONB NOT NULL,
    "strongTopics" JSONB NOT NULL,
    "weakTopics" JSONB NOT NULL,
    "recommendations" JSONB,
    "lastCalculated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamReadiness_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "totalStudyTime" INTEGER NOT NULL DEFAULT 0,
    "topicsMastered" INTEGER NOT NULL DEFAULT 0,
    "testsCompleted" INTEGER NOT NULL DEFAULT 0,
    "questionsAnswered" INTEGER NOT NULL DEFAULT 0,
    "currentStreak" INTEGER NOT NULL DEFAULT 0,
    "longestStreak" INTEGER NOT NULL DEFAULT 0,
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "weeklyProgress" JSONB,
    "achievements" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "mode" "RevisionMode" NOT NULL,
    "topics" JSONB NOT NULL,
    "questions" JSONB NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "score" DOUBLE PRECISION,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "RevisionSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnswerEvaluation" (
    "id" TEXT NOT NULL,
    "responseId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "conceptualScore" DOUBLE PRECISION,
    "depthScore" DOUBLE PRECISION,
    "clarityScore" DOUBLE PRECISION,
    "completeness" DOUBLE PRECISION,
    "feedback" TEXT,
    "missingConcepts" JSONB,
    "suggestions" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnswerEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgeGraph_courseId_key" ON "KnowledgeGraph"("courseId");

-- CreateIndex
CREATE INDEX "KnowledgeGraph_courseId_idx" ON "KnowledgeGraph"("courseId");

-- CreateIndex
CREATE INDEX "DocumentEmbedding_courseId_idx" ON "DocumentEmbedding"("courseId");

-- CreateIndex
CREATE INDEX "DocumentEmbedding_sourceType_idx" ON "DocumentEmbedding"("sourceType");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentEmbedding_sourceId_chunkIndex_key" ON "DocumentEmbedding"("sourceId", "chunkIndex");

-- CreateIndex
CREATE INDEX "ChatSession_userId_idx" ON "ChatSession"("userId");

-- CreateIndex
CREATE INDEX "ChatSession_courseId_idx" ON "ChatSession"("courseId");

-- CreateIndex
CREATE INDEX "ChatMessage_sessionId_idx" ON "ChatMessage"("sessionId");

-- CreateIndex
CREATE INDEX "SlideExplanation_slideId_idx" ON "SlideExplanation"("slideId");

-- CreateIndex
CREATE UNIQUE INDEX "SlideExplanation_slideId_pageNumber_key" ON "SlideExplanation"("slideId", "pageNumber");

-- CreateIndex
CREATE UNIQUE INDEX "PYQAnalysis_courseId_key" ON "PYQAnalysis"("courseId");

-- CreateIndex
CREATE INDEX "PYQAnalysis_courseId_idx" ON "PYQAnalysis"("courseId");

-- CreateIndex
CREATE INDEX "ExamReadiness_userId_idx" ON "ExamReadiness"("userId");

-- CreateIndex
CREATE INDEX "ExamReadiness_courseId_idx" ON "ExamReadiness"("courseId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamReadiness_userId_courseId_key" ON "ExamReadiness"("userId", "courseId");

-- CreateIndex
CREATE UNIQUE INDEX "UserProgress_userId_key" ON "UserProgress"("userId");

-- CreateIndex
CREATE INDEX "UserProgress_userId_idx" ON "UserProgress"("userId");

-- CreateIndex
CREATE INDEX "RevisionSession_userId_idx" ON "RevisionSession"("userId");

-- CreateIndex
CREATE INDEX "RevisionSession_courseId_idx" ON "RevisionSession"("courseId");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerEvaluation_responseId_key" ON "AnswerEvaluation"("responseId");

-- CreateIndex
CREATE INDEX "AnswerEvaluation_responseId_idx" ON "AnswerEvaluation"("responseId");

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ChatSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
