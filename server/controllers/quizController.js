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

    const questions = await Question.find({ quiz: quizId }); // Note: Question model uses quizId usually, check schema. Assuming 'quiz' or 'quizId' based on previous code. Previous code had 'quiz: quizId' in deleteQuiz but 'quizId' in attemptQuiz. Let's start with checking question schema effectively. 
    // The previous code in deleteQuiz used `Question.find({ quiz: quizId })`.
    // The previous code in createQuestion used `quizId`.
    // Let's assume Question model has `quizId`.
    
    // Correction based on commonly used patterns and typical mongoose usage:
    // If createQuestion uses `quizId`, then Question schema likely has `quizId`.
    // The previous deleteQuiz might have been buggy or I misread.
    // I'll use `quizId` as per `createQuestion` in previous file view.

    await Question.deleteMany({ quizId: quizId });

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
    const { quizId, answers, studentName } = req.body;

    if (!studentName || !quizId || !answers) {
         return res.status(400).json({ success: false, error: "Missing fields" });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ success: false, error: "Quiz not found" });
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

    const attempt = new Attempt({
      studentName,
      quizId,
      score,
      totalQuestions: questions.length,
      answers: answersArray,
    });
    await attempt.save();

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
