import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { apiConnector } from "../services/apiConnector";

const TeacherDashboard = () => {
  const { user, token } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        const response = await apiConnector("GET", "/teacher/quizzes", null, {
          Authorization: `Bearer ${token}`,
        });
        console.log("Teacher Quizzes:", response);
        if (response?.data?.success) {
          setQuizzes(response.data.data);
        }
      } catch (error) {
        console.error("Error fetching quizzes:", error);
        toast.error("Failed to load quizzes");
      } finally {
        setLoading(false);
      }
    };
    fetchQuizzes();
  }, [token]);

  const handleDelete = async (quizId) => {
    if (!window.confirm("Are you sure you want to delete this quiz?")) return;
    try {
      await apiConnector("DELETE", `/quizzes/${quizId}`, null, {
        Authorization: `Bearer ${token}`,
      });
      setQuizzes(quizzes.filter((q) => q._id !== quizId));
      toast.success("Quiz deleted");
    } catch (error) {
      toast.error("Failed to delete quiz");
    }
  };

  const copyLink = (quizId) => {
    const link = `${window.location.origin}/quiz/public/${quizId}`;
    navigator.clipboard.writeText(link);
    toast.success("Link copied to clipboard!");
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-500">Welcome, {user?.username}</p>
          </div>
          <Link
            to="/create-quiz"
            className="bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg flex items-center gap-2"
          >
            <span>+</span> Create New Quiz
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.length === 0 ? (
              <div className="col-span-full text-center py-12 text-gray-500">
                No quizzes found. Create your first quiz!
              </div>
            ) : (
              quizzes.map((quiz) => (
                <div
                  key={quiz._id}
                  className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100"
                >
                  <h3 className="text-xl font-bold text-gray-900 mb-2 truncate">
                    {quiz.title}
                  </h3>
                  <p className="text-gray-500 text-sm mb-4 line-clamp-2">
                    {quiz.description}
                  </p>
                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-6">
                    <span className="flex items-center gap-1">
                      ⏱️ {quiz.timer} mins
                    </span>
                    <span className="flex items-center gap-1">
                      ❓ {quiz.totalQuestions || 0} Qs
                    </span>
                  </div>

                  <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                    <div className="flex gap-2">
                      <button
                        onClick={() => copyLink(quiz._id)}
                        className="text-indigo-600 hover:text-indigo-800 text-sm font-medium px-3 py-1.5 bg-indigo-50 rounded-lg"
                      >
                        Share
                      </button>
                      <Link
                        to={`/analytics/${quiz._id}`}
                        className="text-gray-600 hover:text-gray-900 text-sm font-medium px-3 py-1.5 bg-gray-50 rounded-lg"
                      >
                        Results
                      </Link>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        to={`/edit-quiz/${quiz._id}`}
                        className="text-gray-400 hover:text-blue-600 p-1"
                      >
                        ✏️
                      </Link>
                      <button
                        onClick={() => handleDelete(quiz._id)}
                        className="text-gray-400 hover:text-red-600 p-1"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;
