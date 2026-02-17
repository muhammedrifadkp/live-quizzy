import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { apiConnector } from "../services/apiConnector";

const PublicQuizLanding = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const response = await apiConnector("GET", `/public/quizzes/${id}`);
        if (response?.data?.success) {
          setQuiz(response.data.data.quiz);
        } else {
          toast.error("Quiz not found");
        }
      } catch (e) {
        console.error(e);
        toast.error("Failed to load quiz");
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [id]);

  const handleStart = (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Please enter your name");

    localStorage.setItem(`quiz_student_${id}`, name);
    navigate(`/q/${id}/take`, { state: { studentName: name } });
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );

  if (!quiz)
    return (
      <div className="min-h-screen flex items-center justify-center text-xl text-gray-600">
        Quiz not found or link expired.
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="bg-white max-w-lg w-full rounded-3xl shadow-2xl p-8 md:p-12 text-center">
        <div className="mb-8">
          <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">
            📝
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
            {quiz.title}
          </h1>
          <p className="text-gray-600">{quiz.description}</p>
        </div>

        <div className="flex justify-center gap-6 mb-8 text-sm text-gray-500 font-medium">
          <span className="px-4 py-2 bg-gray-50 rounded-lg">
            ⏱️ {quiz.timer} mins
          </span>
          <span className="px-4 py-2 bg-gray-50 rounded-lg">
            ❓ {quiz.totalQuestions || "Multiple"} Questions
          </span>
        </div>

        <form onSubmit={handleStart} className="space-y-4">
          <div className="text-left">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Enter your full name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="John Doe"
              className="w-full px-5 py-4 bg-gray-50 border-2 border-gray-100 rounded-xl focus:border-indigo-500 focus:bg-white outline-none transition-all text-lg"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-lg rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all transform active:scale-95"
          >
            Start Quiz
          </button>
        </form>
      </div>
    </div>
  );
};

export default PublicQuizLanding;
