const Quiz = require("../models/Quiz");
const Question = require("../models/Question");
const Attempt = require("../models/Attempt");
const User = require("../models/User");

// ✅
exports.createQuiz = async (req, res) => {
  try {
    const { title, description, timer, shuffleQuestions } = req.body;
    const user = req.user;

    if (!title || !timer) {
      return res.status(400).json({
        success: false,
        error: "Please provide title and timer",
      });
    }

    const quiz = await Quiz.create({
      title,
      description,
      timer,
      shuffleQuestions: shuffleQuestions ?? true,
      createdBy: user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Quiz created successfully",
      data: quiz,
    });
  } catch (e) {
    console.log("ERROR CREATING QUIZ: ", e);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
};

// ✅
exports.updateQuiz = async (req, res) => {
  try {
    const { title, description, timer, shuffleQuestions } = req.body;
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res
        .status(404)
        .json({ success: false, message: "Quiz not found" });
    }

    if(quiz.createdBy.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: "Unauthorized"});
    }

    quiz.title = title;
    quiz.description = description;
    quiz.timer = timer;
    quiz.shuffleQuestions = shuffleQuestions;

    await quiz.save();

    return res.status(200).json({
      success: true,
      message: "Quiz updated successfully",
      data: quiz,
    });
  } catch (e) {
    console.log("ERROR UPDATING QUIZ : ", e);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
};

// ✅
exports.deleteQuiz = async (req, res) => {
  try {
    const quizId = req.params.id;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res
        .status(404)
        .json({ success: false, message: "Quiz not found" });
    }
    
    if(quiz.createdBy.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: "Unauthorized"});
    }

    // Clean up related data
    await Question.deleteMany({ quizId: quizId });
    await Attempt.deleteMany({ quizId: quizId });

    await Quiz.findByIdAndDelete(quizId);

    return res.status(200).json({
      success: true,
      message: "Quiz deleted successfully",
    });
  } catch (e) {
    console.log("ERROR DELETING QUIZ : ", e);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
};

// ✅
exports.getTeacherQuizzes = async (req, res) => {
  try {
    const userId = req.user.id;
    const quizzes = await Quiz.find({ createdBy: userId }).populate("createdBy", "username email");
    return res.status(200).json({
      success: true,
      data: quizzes,
    });
  } catch (e) {
    console.log("ERROR GETTING QUIZZES : ", e);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
};

// ✅ Public Access
exports.getQuizById = async (req, res) => {
  try {
    const quizId = req.params.id;
    const quiz = await Quiz.findById(quizId).populate(
      "createdBy",
      "username email"
    );
    if (!quiz) {
      return res
        .status(404)
        .json({ success: false, message: "Quiz not found" });
    }
    return res.status(200).json({
      success: true,
      data: quiz,
    });
  } catch (e) {
    console.log("ERROR GETTING QUIZ : ", e);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
};

// ✅ Anonymous Attempt
exports.attemptQuiz = async (req, res) => {
  try {
    const { quizId, answers, studentName, userId } = req.body;

    if (!studentName || !quizId || !answers) {
         return res.status(400).json({ success: false, error: "Missing fields" });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ success: false, error: "Quiz not found" });
    }

    // One-time attempt check for logged-in users
    if (userId) {
        const existingAttempt = await Attempt.findOne({ quizId, userId });
        if(existingAttempt) {
            return res.status(400).json({ success: false, error: "You have already attempted this quiz." });
        }
    }

    const questions = await Question.find({ quizId });

    let score = 0;
    const answersArray = [];

    for (const question of questions) {
      const userAnswer = answers.find(
        (ans) => ans.questionId === question._id.toString()
      );
      if (userAnswer) {
        // Find the selected option in the question's options
        const selectedOption = question.options.find(opt => opt._id.toString() === userAnswer.selectedOption);
        
        if (selectedOption && selectedOption.isCorrect) {
          score += 1;
        }
        answersArray.push({
          questionId: question._id,
          selectedOption: userAnswer.selectedOption,
        });
      }
    }

    const attemptPayload = {
      studentName,
      quizId,
      score,
      totalQuestions: questions.length,
      answers: answersArray,
    };

    if (userId) {
        attemptPayload.userId = userId;
    }

    const attempt = new Attempt(attemptPayload);
    await attempt.save();

    // Update User's attemptedQuizzes
    if (userId) {
        await User.findByIdAndUpdate(userId, {
            $addToSet: { attemptedQuizzes: quizId }
        });
    }

    return res.status(200).json({
      success: true,
      message: "Quiz attempted successfully",
      score,
      totalQuestions: questions.length,
      attemptId: attempt._id
    });
  } catch (e) {
    console.error("ERROR ATTEMPTING QUIZ:", e.message);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
};

// ✅
exports.getQuizAttempts = async (req, res) => {
  try {
    const quizId = req.params.id;
    
    // Check ownership
    const quiz = await Quiz.findById(quizId);
    if(!quiz) return res.status(404).json({message: "Quiz not found"});
    if(quiz.createdBy.toString() !== req.user.id) return res.status(403).json({message: "Unauthorized"});

    const attempts = await Attempt.find({ quizId }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      data: attempts,
      quizTitle: quiz.title
    });
  } catch (e) {
    console.error("ERROR FETCHING QUIZ ATTEMPTS:", e.message);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
};

// ✅ Aggegrated History for Teacher
exports.getTeacherQuizHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Get all quizzes created by the user
    const quizzes = await Quiz.find({ createdBy: userId }).select("_id title createdAt");

    if (!quizzes.length) {
      return res.status(200).json({
        success: true,
        data: [],
      });
    }

    const quizIds = quizzes.map((q) => q._id);

    // 2. Aggregate attempts for these quizzes
    const attemptsStats = await Attempt.aggregate([
      { $match: { quizId: { $in: quizIds } } },
      {
        $group: {
          _id: "$quizId",
          totalAttempts: { $sum: 1 },
          avgScore: { $avg: "$score" },
        },
      },
    ]);

    // 3. Merge stats into quizzes
    const historyData = quizzes.map((quiz) => {
      const stats = attemptsStats.find((s) => s._id.toString() === quiz._id.toString());
      return {
        _id: quiz._id,
        title: quiz.title,
        createdAt: quiz.createdAt,
        totalAttempts: stats ? stats.totalAttempts : 0,
        avgScore: stats ? Math.round(stats.avgScore * 10) / 10 : 0, // Round to 1 decimal
      };
    });
    
    // Sort by most recent
    historyData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.status(200).json({
      success: true,
      data: historyData,
    });
  } catch (e) {
    console.error("ERROR FETCHING TEACHER HISTORY:", e);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
};

// Public route to get quiz details + (safe) questions for taking the quiz
exports.getPublicQuiz = async (req, res) => {
    try {
        const quizId = req.params.id;
        const quiz = await Quiz.findById(quizId).select("-createdAt -updatedAt -__v");
        
        if(!quiz) return res.status(404).json({message: "Quiz not found"});

        const questions = await Question.find({ quizId }).select("-createdAt -updatedAt -__v");

        // Sanitize questions (remove isCorrect)
        const sanitizedQuestions = questions.map(q => {
            const qObj = q.toObject();
            qObj.options = qObj.options.map(opt => ({
                _id: opt._id,
                text: opt.text
                // isCorrect is removed
            }));
            return qObj;
        });

        return res.status(200).json({
            success: true,
            data: {
                quiz,
                questions: sanitizedQuestions
            }
        });

    } catch (e) {
        console.error("ERROR FETCHING PUBLIC QUIZ:", e.message);
        return res.status(500).json({
            success: false,
            error: "Internal server error",
        });
    }
}
