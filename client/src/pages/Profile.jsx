import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import React, { useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import TeacherDashboard from "./TeacherDashboard";
import { apiConnector } from "../services/apiConnector";
import { quizEndpoints } from "../services/APIs";
import toast from "react-hot-toast";
import {
  FaTrophy,
  FaChartLine,
  FaClock,
  FaStar,
  FaPlay,
  FaHistory,
  FaQrcode,
  FaArrowRight,
} from "react-icons/fa";

const Profile = () => {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  // Render TeacherDashboard for admin/teacher roles
  if (user.role === "admin" || user.role === "teacher") {
    return <TeacherDashboard />;
  }

  // Student Dashboard below
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    quizzesAttempted: 0,
    averageScore: 0,
    bestScore: 0,
    totalTime: 0,
  });
  const [recentAttempts, setRecentAttempts] = useState([]);
  const [availableQuizzes, setAvailableQuizzes] = useState([]);
  const [sessionCode, setSessionCode] = useState("");

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");

      // Fetch user attempts
      const attemptsRes = await apiConnector(
        "GET",
        quizEndpoints.GET_USER_ATTEMPS,
        null,
        {
          Authorization: `Bearer ${token}`,
        },
      );
      const attempts = attemptsRes?.data?.data || [];

      // Fetch available quizzes
      const quizzesRes = await apiConnector(
        "GET",
        quizEndpoints.GET_ALL_QUIZES,
        null,
        {
          Authorization: `Bearer ${token}`,
        },
      );
      const quizzes = quizzesRes?.data?.data || [];

      // Calculate statistics
      const quizzesAttempted = attempts.length;
      const totalScore = attempts.reduce(
        (sum, attempt) => sum + (attempt.score || 0),
        0,
      );
      const averageScore =
        quizzesAttempted > 0 ? (totalScore / quizzesAttempted).toFixed(1) : 0;
      const bestScore =
        attempts.length > 0
          ? Math.max(...attempts.map((a) => a.score || 0))
          : 0;

      setStats({
        quizzesAttempted,
        averageScore,
        bestScore,
        totalTime: quizzesAttempted * 15, // Approximate
      });

      setRecentAttempts(attempts.slice(0, 5));
      setAvailableQuizzes(quizzes.slice(0, 6));
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSession = () => {
    if (!sessionCode.trim()) {
      toast.error("Please enter a session code");
      return;
    }
    navigate(`/join/${sessionCode.toUpperCase()}`);
  };

  const StatCard = ({ icon: Icon, title, value, subtitle, color, bgColor }) => (
    <div
      className={`${bgColor} rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`${color} bg-opacity-10 p-3 rounded-xl`}>
          <Icon className={`text-2xl ${color}`} />
        </div>
      </div>
      <h3 className="text-3xl font-bold text-gray-800 mb-1">{value}</h3>
      <p className="text-gray-600 text-sm font-medium">{title}</p>
      {subtitle && <p className="text-gray-500 text-xs mt-1">{subtitle}</p>}
    </div>
  );

  const QuizCard = ({ quiz }) => {
    const attempted = user?.attemptedQuizzes?.includes(quiz._id);

    return (
      <div
        onClick={() => navigate(`/quiz/${quiz._id}`)}
        className="bg-white rounded-xl p-6 shadow-md hover:shadow-xl transition-all duration-300 transform hover:scale-105 cursor-pointer group relative overflow-hidden"
      >
        {attempted && (
          <div className="absolute top-3 right-3">
            <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">
              ✓ Completed
            </span>
          </div>
        )}

        <h3 className="text-lg font-bold text-gray-800 mb-2 line-clamp-2 group-hover:text-indigo-600 transition-colors">
          {quiz.title}
        </h3>
        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
          {quiz.description}
        </p>

        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="flex items-center">
            <FaClock className="mr-1" />
            {quiz.timer} min
          </span>
          <span>{quiz.createdBy?.username}</span>
        </div>

        <div className="mt-4 flex items-center text-indigo-600 font-medium text-sm group-hover:translate-x-2 transition-transform">
          {attempted ? "Retake Quiz" : "Start Quiz"}{" "}
          <FaArrowRight className="ml-2" />
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-10rem)] bg-gradient-to-br from-gray-50 to-indigo-50 p-4 md:p-8 rounded-2xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-2">
          Welcome back, {user?.username}! 👋
        </h1>
        <p className="text-gray-600">Ready to test your knowledge today?</p>
      </div>

      {/* User Info Card */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 md:p-8 mb-8 text-white shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="text-2xl font-bold mb-4">Profile Information</h2>
            <div className="space-y-2">
              <p className="flex items-center">
                <span className="font-semibold mr-2">Email:</span>
                <span className="opacity-90">{user.email}</span>
              </p>
              <p className="flex items-center">
                <span className="font-semibold mr-2">Role:</span>
                <span className="opacity-90 capitalize">{user.role}</span>
              </p>
              <p className="flex items-center">
                <span className="font-semibold mr-2">Member since:</span>
                <span className="opacity-90">
                  {formatDistanceToNow(new Date(user.createdAt), {
                    addSuffix: true,
                  })}
                </span>
              </p>
            </div>
          </div>

          {/* Join Session */}
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-3 flex items-center">
              <FaQrcode className="mr-2" />
              Join Live Session
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter session code"
                value={sessionCode}
                onChange={(e) => setSessionCode(e.target.value.toUpperCase())}
                onKeyPress={(e) => e.key === "Enter" && handleJoinSession()}
                className="flex-1 px-4 py-3 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white"
                maxLength={6}
              />
              <button
                onClick={handleJoinSession}
                className="bg-white text-indigo-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              >
                Join
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={FaPlay}
          title="Quizzes Attempted"
          value={stats.quizzesAttempted}
          color="text-blue-600"
          bgColor="bg-blue-50"
        />
        <StatCard
          icon={FaChartLine}
          title="Average Score"
          value={`${stats.averageScore}%`}
          color="text-purple-600"
          bgColor="bg-purple-50"
        />
        <StatCard
          icon={FaTrophy}
          title="Best Score"
          value={`${stats.bestScore}%`}
          color="text-amber-600"
          bgColor="bg-amber-50"
        />
        <StatCard
          icon={FaStar}
          title="Total Time"
          value={`${stats.totalTime}m`}
          subtitle="Time spent learning"
          color="text-green-600"
          bgColor="bg-green-50"
        />
      </div>

      {/* Available Quizzes */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            Available Quizzes
          </h2>
          <button
            onClick={() => navigate("/")}
            className="text-indigo-600 hover:text-indigo-700 font-medium text-sm"
          >
            View All →
          </button>
        </div>

        {availableQuizzes.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center shadow-lg">
            <FaPlay className="text-6xl text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">No quizzes available yet</p>
            <button
              onClick={() => navigate("/")}
              className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Browse Quizzes
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableQuizzes.map((quiz) => (
              <QuizCard key={quiz._id} quiz={quiz} />
            ))}
          </div>
        )}
      </div>

      {/* Recent History */}
      <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center">
            <FaHistory className="mr-3 text-indigo-600" />
            Recent Activity
          </h2>
          <button
            onClick={() => navigate("/dashboard/history")}
            className="text-indigo-600 hover:text-indigo-700 font-medium text-sm"
          >
            View All →
          </button>
        </div>

        {recentAttempts.length === 0 ? (
          <div className="text-center py-12">
            <FaClock className="text-6xl text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">No quiz attempts yet</p>
            <button
              onClick={() => navigate("/")}
              className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Take Your First Quiz
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {recentAttempts.map((attempt, index) => (
              <div
                key={attempt._id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div className="bg-indigo-100 text-indigo-600 w-10 h-10 rounded-full flex items-center justify-center font-bold">
                    {index + 1}
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-800">
                      {attempt.quizId?.title || "Quiz"}
                    </h4>
                    <p className="text-sm text-gray-600">
                      {formatDistanceToNow(new Date(attempt.completedAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className={`text-2xl font-bold ${
                      attempt.score >= 80
                        ? "text-green-600"
                        : attempt.score >= 60
                          ? "text-amber-600"
                          : "text-red-600"
                    }`}
                  >
                    {attempt.score}%
                  </div>
                  <p className="text-xs text-gray-500">Score</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
