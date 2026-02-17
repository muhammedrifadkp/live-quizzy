import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import toast from "react-hot-toast";

const TakeQuiz = () => {
  const { code } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket();

  const {
    participantId,
    studentName,
    questions: initialQuestions,
    timer,
    shuffleQuestions,
  } = location.state || {};

  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(timer * 60); // Convert minutes to seconds
  const [quizEnded, setQuizEnded] = useState(false);

  // Shuffle questions if needed
  useEffect(() => {
    if (!initialQuestions) {
      toast.error("No quiz data");
      navigate(`/join/${code}`);
      return;
    }

    let processedQuestions = [...initialQuestions];

    if (shuffleQuestions) {
      // Fisher-Yates shuffle
      for (let i = processedQuestions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [processedQuestions[i], processedQuestions[j]] = [
          processedQuestions[j],
          processedQuestions[i],
        ];
      }
    }

    setQuestions(processedQuestions);
  }, [initialQuestions, shuffleQuestions, code, navigate]);

  // Timer
  useEffect(() => {
    if (quizEnded || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleQuizEnd();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft, quizEnded]);

  // Listen for quiz end from teacher
  useEffect(() => {
    if (!socket || !isConnected) return;

    socket.on("quiz-ended", (data) => {
      setQuizEnded(true);
      toast.success("Quiz ended by teacher!");
      navigate(`/student/results/${code}`, {
        state: {
          leaderboard: data.leaderboard,
          studentName,
        },
      });
    });

    return () => {
      socket.off("quiz-ended");
    };
  }, [socket, isConnected, code, navigate, studentName]);

  const handleQuizEnd = () => {
    setQuizEnded(true);
    toast.info("Time's up!");
  };

  const handleAnswerSelect = (optionIndex) => {
    setSelectedAnswer(optionIndex);
  };

  const handleNextQuestion = () => {
    if (selectedAnswer === null) {
      toast.error("Please select an answer");
      return;
    }

    const currentQuestion = questions[currentQuestionIndex];

    // Submit answer via WebSocket
    socket.emit("submit-answer", {
      sessionCode: code.toUpperCase(),
      participantId,
      questionId: currentQuestion._id,
      selectedOption: selectedAnswer,
    });

    // Save answer locally
    setAnswers({
      ...answers,
      [currentQuestion._id]: selectedAnswer,
    });

    // Move to next question or finish
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer(null);
    } else {
      toast.success(
        "Quiz completed! Waiting for teacher to end the session...",
      );
      setQuizEnded(true);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (!questions.length) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  if (quizEnded && Object.keys(answers).length === questions.length) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-12 text-center max-w-md">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-3xl font-bold text-gray-800 mb-4">
            Quiz Completed!
          </h2>
          <p className="text-gray-600 mb-6">
            You've answered all questions. Waiting for the teacher to end the
            session and show results...
          </p>
          <div className="flex items-center justify-center space-x-2">
            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse"></div>
            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse delay-75"></div>
            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse delay-150"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-indigo-50 p-4">
      <div className="max-w-3xl mx-auto pt-8">
        <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <p className="text-sm text-gray-500">
                Question {currentQuestionIndex + 1} of {questions.length}
              </p>
              <p className="text-lg font-semibold text-gray-800">
                {studentName}
              </p>
            </div>
            <div
              className={`text-2xl font-bold ${timeLeft < 60 ? "text-red-600 animate-pulse" : "text-indigo-600"}`}
            >
              ⏱️ {formatTime(timeLeft)}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-8">
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-gradient-to-r from-indigo-500 to-purple-500 h-3 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>

          {/* Question */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              {currentQuestion.questionText}
            </h2>

            {/* Options */}
            <div className="space-y-4">
              {currentQuestion.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleAnswerSelect(index)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all transform hover:scale-102 ${
                    selectedAnswer === index
                      ? "border-indigo-500 bg-indigo-50 shadow-lg"
                      : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mr-4 ${
                        selectedAnswer === index
                          ? "bg-indigo-500 text-white"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {String.fromCharCode(65 + index)}
                    </div>
                    <span className="text-gray-800">{option.text}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Next Button */}
          <button
            onClick={handleNextQuestion}
            disabled={selectedAnswer === null}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:from-indigo-700 hover:to-purple-700 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
          >
            {currentQuestionIndex === questions.length - 1
              ? "Finish Quiz"
              : "Next Question →"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TakeQuiz;
