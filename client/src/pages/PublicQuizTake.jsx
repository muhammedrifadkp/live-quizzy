import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { apiConnector } from "../services/apiConnector";
import { useSelector } from "react-redux";

const PublicQuizTake = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studentName, setStudentName] = useState(
    location.state?.studentName || localStorage.getItem(`quiz_student_${id}`),
  );

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { questionId: selectedOptionId }
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!studentName) {
      navigate(`/q/${id}`);
      return;
    }

    const fetchQuiz = async () => {
      try {
        const response = await apiConnector("GET", `/public/quizzes/${id}`);
        if (response?.data?.success) {
          const data = response.data.data;
          setQuiz(data.quiz);

          // Shuffle logic if enabled
          let qList = data.questions;
          if (data.quiz.shuffleQuestions) {
            qList = qList.sort(() => Math.random() - 0.5);
          }
          setQuestions(qList);
          setTimeLeft(data.quiz.timer * 60);
        }
      } catch (e) {
        console.error(e);
        toast.error("Failed to load quiz");
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [id, studentName]);

  // Timer
  useEffect(() => {
    if (timeLeft <= 0 || submitting) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit(); // Auto submit
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, submitting]);

  const handleAnswer = (questionId, optionId) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    const toastId = toast.loading("Submitting quiz...");

    // Prepare payload
    const answersArray = Object.entries(answers).map(([qId, oId]) => ({
      questionId: qId,
      selectedOption: oId, // This should be option ID
    }));

    try {
      const res = await apiConnector("POST", "/public/quizzes/attempt", {
        quizId: id,
        studentName,
        answers: answersArray,
      });

      if (res?.data?.success) {
        toast.success("Quiz submitted!");
        // Redirect to result page (we can create one or just show here)
        // Let's create a simple result view in-place for now or redirect
        navigate(`/q/${id}/result`, {
          state: { score: res.data.score, total: res.data.totalQuestions },
        });
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to submit quiz");
      setSubmitting(false); // Enable retry
    } finally {
      toast.dismiss(toastId);
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-sm sticky top-0 z-10 px-6 py-4 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800 truncate max-w-xs">
            {quiz.title}
          </h2>
          <p className="text-sm text-gray-500">{studentName}</p>
        </div>
        <div
          className={`text-2xl font-mono font-bold ${timeLeft < 60 ? "text-red-500 animate-pulse" : "text-indigo-600"}`}
        >
          {formatTime(timeLeft)}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 h-2">
        <div
          className="bg-indigo-600 h-2 transition-all duration-300"
          style={{ width: `${progress}%` }}
        ></div>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-3xl w-full">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 md:p-12 mb-8 min-h-[400px] flex flex-col justify-center">
            <span className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">
              Question {currentQuestionIndex + 1} of {questions.length}
            </span>
            <h3 className="text-2xl md:text-3xl font-bold text-gray-800 mb-8 leading-snug">
              {currentQuestion.questionText}
            </h3>

            <div className="space-y-4">
              {currentQuestion.options.map((opt) => (
                <button
                  key={opt._id}
                  onClick={() => handleAnswer(currentQuestion._id, opt._id)}
                  className={`w-full text-left p-5 rounded-xl border-2 transition-all group hover:scale-[1.01] ${
                    answers[currentQuestion._id] === opt._id
                      ? "border-indigo-500 bg-indigo-50 shadow-md"
                      : "border-gray-200 hover:border-indigo-300 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                        answers[currentQuestion._id] === opt._id
                          ? "border-indigo-600 bg-indigo-600"
                          : "border-gray-300 group-hover:border-indigo-400"
                      }`}
                    >
                      {answers[currentQuestion._id] === opt._id && (
                        <div className="w-2.5 h-2.5 bg-white rounded-full"></div>
                      )}
                    </div>
                    <span
                      className={`text-lg ${answers[currentQuestion._id] === opt._id ? "text-indigo-900 font-medium" : "text-gray-700"}`}
                    >
                      {opt.text}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-between items-center">
            <button
              onClick={() =>
                setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))
              }
              disabled={currentQuestionIndex === 0}
              className="px-6 py-3 text-gray-500 font-medium hover:text-gray-900 disabled:opacity-30 disabled:hover:text-gray-500"
            >
              ← Previous
            </button>

            {isLastQuestion ? (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-8 py-4 bg-green-600 text-white font-bold text-lg rounded-xl shadow-lg hover:bg-green-700 hover:scale-105 transition-all"
              >
                Submit Quiz
              </button>
            ) : (
              <button
                onClick={() =>
                  setCurrentQuestionIndex((prev) =>
                    Math.min(questions.length - 1, prev + 1),
                  )
                }
                className="px-8 py-4 bg-indigo-600 text-white font-bold text-lg rounded-xl shadow-lg hover:bg-indigo-700 hover:scale-105 transition-all"
              >
                Next Question →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicQuizTake;
