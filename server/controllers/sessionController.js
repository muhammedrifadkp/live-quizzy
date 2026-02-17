const QuizSession = require("../models/QuizSession");
const Quiz = require("../models/Quiz");
const Question = require("../models/Question");
const QRCode = require("qrcode");
const { customAlphabet } = require("nanoid");

// Generate 6-character uppercase alphanumeric code
const nanoid = customAlphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", 6);

// Create a new quiz session
exports.createSession = async (req, res) => {
  try {
    const { quizId, batchId } = req.body;
    const teacherId = req.user.id;

    // Verify quiz exists and belongs to teacher
    const quiz = await Quiz.findById(quizId);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    if (quiz.createdBy.toString() !== teacherId && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to create a session for this quiz",
      });
    }

    // Generate unique session code
    let sessionCode;
    let isUnique = false;

    while (!isUnique) {
      sessionCode = nanoid();
      const existing = await QuizSession.findOne({ sessionCode });
      if (!existing) {
        isUnique = true;
      }
    }

    // Create session
    const session = await QuizSession.create({
      quiz: quizId,
      teacher: teacherId,
      batch: batchId || null,
      sessionCode,
      status: "waiting",
      participants: [],
    });

    const populatedSession = await QuizSession.findById(session._id)
      .populate("quiz", "title description timer")
      .populate("batch", "name");

    return res.status(201).json({
      success: true,
      message: "Session created successfully",
      data: populatedSession,
    });
  } catch (error) {
    console.error("Error creating session:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create session",
      error: error.message,
    });
  }
};

// Get session by code (for students joining)
exports.getSessionByCode = async (req, res) => {
  try {
    const { code } = req.params;

    const session = await QuizSession.findOne({ sessionCode: code.toUpperCase() })
      .populate("quiz", "title description timer")
      .populate("teacher", "username");

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        sessionCode: session.sessionCode,
        status: session.status,
        quiz: session.quiz,
        teacher: session.teacher,
        participantCount: session.participants.length,
      },
    });
  } catch (error) {
    console.error("Error getting session:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get session",
      error: error.message,
    });
  }
};

// Get active sessions for teacher
exports.getActiveSessionsForTeacher = async (req, res) => {
  try {
    const teacherId = req.user.id;

    const sessions = await QuizSession.find({
      teacher: teacherId,
      status: { $in: ["waiting", "active"] },
    })
      .populate("quiz", "title description")
      .populate("batch", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    console.error("Error getting active sessions:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get active sessions",
      error: error.message,
    });
  }
};

// Get all sessions for teacher (including ended)
exports.getAllSessionsForTeacher = async (req, res) => {
  try {
    const teacherId = req.user.id;

    const sessions = await QuizSession.find({
      teacher: teacherId,
    })
      .populate("quiz", "title description")
      .populate("batch", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    console.error("Error getting sessions:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get sessions",
      error: error.message,
    });
  }
};

// Get session participants
exports.getSessionParticipants = async (req, res) => {
  try {
    const { id } = req.params;

    const session = await QuizSession.findById(id);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found",
      });
    }

    // Verify teacher owns this session
    if (session.teacher.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to view this session",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        participants: session.participants.map((p) => ({
          id: p._id,
          name: p.name,
          joinedAt: p.joinedAt,
          answersCount: p.answers.length,
          score: p.score,
        })),
      },
    });
  } catch (error) {
    console.error("Error getting participants:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get participants",
      error: error.message,
    });
  }
};

// End session
exports.endSession = async (req, res) => {
  try {
    const { id } = req.params;

    const session = await QuizSession.findById(id);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found",
      });
    }

    // Verify teacher owns this session
    if (session.teacher.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to end this session",
      });
    }

    session.status = "ended";
    session.endedAt = new Date();
    await session.save();

    return res.status(200).json({
      success: true,
      message: "Session ended successfully",
      data: session,
    });
  } catch (error) {
    console.error("Error ending session:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to end session",
      error: error.message,
    });
  }
};

// Get session results
exports.getSessionResults = async (req, res) => {
  try {
    const { id } = req.params;

    const session = await QuizSession.findById(id)
      .populate("quiz", "title description")
      .populate("teacher", "username");

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found",
      });
    }

    // Get questions to calculate total
    const questions = await Question.find({ quizId: session.quiz._id });

    // Sort participants by score
    const leaderboard = session.participants
      .map((p) => ({
        id: p._id,
        name: p.name,
        score: p.score,
        totalQuestions: questions.length,
        completedAt: p.completedAt,
      }))
      .sort((a, b) => b.score - a.score);

    return res.status(200).json({
      success: true,
      data: {
        session: {
          sessionCode: session.sessionCode,
          quiz: session.quiz,
          teacher: session.teacher,
          status: session.status,
          startedAt: session.startedAt,
          endedAt: session.endedAt,
        },
        leaderboard,
        totalQuestions: questions.length,
      },
    });
  } catch (error) {
    console.error("Error getting session results:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get session results",
      error: error.message,
    });
  }
};

// Generate QR code for session
exports.generateQRCode = async (req, res) => {
  try {
    const { id } = req.params;

    const session = await QuizSession.findById(id);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found",
      });
    }

    // Generate join URL
    const joinUrl = `${process.env.CORS_ORIGIN}/join/${session.sessionCode}`;

    // Generate QR code as data URL
    const qrCodeDataUrl = await QRCode.toDataURL(joinUrl, {
      width: 300,
      margin: 2,
    });

    return res.status(200).json({
      success: true,
      data: {
        qrCode: qrCodeDataUrl,
        joinUrl,
        sessionCode: session.sessionCode,
      },
    });
  } catch (error) {
    console.error("Error generating QR code:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate QR code",
      error: error.message,
    });
  }
};
