const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../middleware/Auth");

// Import Controllers
const {
  createQuiz,
  updateQuiz,
  deleteQuiz,
  getTeacherQuizzes,
  getQuizById,
  attemptQuiz,
  getQuizAttempts,
  getTeacherQuizHistory,
  getPublicQuiz
} = require("../controllers/quizController");

const {
  createQuestion,
  updateQuestion,
  deleteQuestion,
  getQuizQuestions,
} = require("../controllers/questionController");

const { login, register } = require("../controllers/userController");
const { createSession, getSession, joinSession, updateSessionStatus } = require("../controllers/sessionController");

// User Authentication
router.post("/login", login);
router.post("/register", register);

// Quiz routes (Teacher - Protected)
router.get("/teacher/quizzes", authMiddleware, getTeacherQuizzes);
router.post("/quizzes", authMiddleware, createQuiz);
router.get("/quizzes/:id", authMiddleware, getQuizById); // Teacher view (with correct answers maybe? actually getQuizById in controller shows everything)
router.put("/quizzes/:id", authMiddleware, updateQuiz);
router.delete("/quizzes/:id", authMiddleware, deleteQuiz);
router.get("/quizzes/:id/attempts", authMiddleware, getQuizAttempts);
router.get("/teacher/history", authMiddleware, getTeacherQuizHistory);

// Session Routes (Real-time Quiz)
router.post("/sessions", authMiddleware, createSession); // Create new session
router.post("/sessions/status", authMiddleware, updateSessionStatus); // Update status
router.get("/sessions/:code", getSession); // Get session info (public/protected depending on need)
router.post("/sessions/join", joinSession); // Student joins (public)

// Question routes (Teacher - Protected)
router.get("/questions/:id", authMiddleware, getQuizQuestions); // Get questions for a quiz
router.post("/questions", authMiddleware, createQuestion);
router.put("/questions/:id", authMiddleware, updateQuestion);
router.delete("/questions/:id", authMiddleware, deleteQuestion);

// Public Routes (Students)
router.get("/public/quizzes/:id", getPublicQuiz); // Get quiz details and questions (sanitized)
router.post("/public/quizzes/attempt", attemptQuiz); // Submit attempt

module.exports = router;
