import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { apiConnector } from "../services/apiConnector";
import ConfirmationModal from "../components/common/ConfirmationModal";

const TeacherDashboard = () => {
  const { user, token } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmationModal, setConfirmationModal] = useState(null);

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
    setConfirmationModal({
      isOpen: true,
      title: "Delete Quiz",
      message:
        "Are you sure you want to delete this quiz? This action cannot be undone.",
      onConfirm: async () => {
        try {
          await apiConnector("DELETE", `/quizzes/${quizId}`, null, {
            Authorization: `Bearer ${token}`,
          });
          setQuizzes((prev) => prev.filter((q) => q._id !== quizId));
          toast.success("Quiz deleted");
        } catch (error) {
          toast.error("Failed to delete quiz");
          console.error(error);
        } finally {
          setConfirmationModal(null);
        }
      },
      onClose: () => setConfirmationModal(null),
    });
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
                  onClick={() => navigate(`/teacher/live/${quiz._id}`)}
                  className="group relative bg-white rounded-2xl p-6 shadow-sm border border-gray-100 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-500 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                  <div className="mb-4">
                    <h3 className="text-xl font-bold text-gray-900 mb-2 truncate group-hover:text-indigo-600 transition-colors">
                      {quiz.title}
                    </h3>
                    <p className="text-gray-500 text-sm line-clamp-2 h-10 leading-relaxed">
                      {quiz.description || "No description provided."}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-6">
                    <span className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-md">
                      ⏱️ {quiz.timer}m
                    </span>
                    <span className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-md">
                      ❓ {quiz.totalQuestions || 0} Qs
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/teacher/live/${quiz._id}`);
                      }}
                      className="flex items-center gap-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white px-4 py-2 rounded-lg font-semibold transition-all duration-200 text-sm"
                    >
                      <span>🚀</span> Start Live
                    </button>

                    <div className="flex items-center gap-1">
                      <Link
                        to={`/edit-quiz/${quiz._id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Edit Quiz"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                          />
                        </svg>
                      </Link>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(quiz._id);
                        }}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Quiz"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
      {confirmationModal && <ConfirmationModal {...confirmationModal} />}
    </div>
  );
};

export default TeacherDashboard;
