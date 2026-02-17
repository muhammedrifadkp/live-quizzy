import { useSelector } from "react-redux";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiConnector } from "../services/apiConnector";
import { quizEndpoints } from "../services/APIs/index";
import {
  FaSearch,
  FaClock,
  FaUser,
  FaCheckCircle,
  FaPlay,
} from "react-icons/fa";

const Home = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [filteredQuizzes, setFilteredQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const { token, user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const response = await apiConnector(
        "GET",
        quizEndpoints.GET_ALL_QUIZES,
        null,
        {
          Authorization: `Bearer ${token}`,
        },
      );

      if (!response.data.success) {
        throw new Error(response.data.message);
      }

      setQuizzes(response.data.data);
      setFilteredQuizzes(response.data.data);
    } catch (e) {
      console.log("COULDN'T GET QUIZZES");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuizzes();
  }, []);

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredQuizzes(quizzes);
    } else {
      const filtered = quizzes.filter(
        (quiz) =>
          quiz.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          quiz.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          quiz.createdBy?.username
            .toLowerCase()
            .includes(searchTerm.toLowerCase()),
      );
      setFilteredQuizzes(filtered);
    }
  }, [searchTerm, quizzes]);

  const QuizCard = ({ quiz }) => {
    const attempted = user?.attemptedQuizzes?.includes(quiz._id);

    return (
      <div
        onClick={() => navigate(`/quiz/${quiz._id}`)}
        className="bg-white rounded-2xl p-6 shadow-md hover:shadow-2xl transition-all duration-300 transform hover:scale-105 cursor-pointer group relative overflow-hidden"
      >
        {/* Gradient overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/5 to-purple-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

        {/* Attempted badge */}
        {attempted && (
          <div className="absolute top-4 right-4 z-10">
            <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-full flex items-center shadow-sm">
              <FaCheckCircle className="mr-1" />
              Completed
            </span>
          </div>
        )}

        <div className="relative z-10">
          {/* Quiz Title */}
          <h3 className="text-xl font-bold text-gray-800 mb-3 line-clamp-2 group-hover:text-indigo-600 transition-colors">
            {quiz.title}
          </h3>

          {/* Quiz Description */}
          <p className="text-sm text-gray-600 mb-4 line-clamp-3 leading-relaxed">
            {quiz.description}
          </p>

          {/* Quiz Meta Info */}
          <div className="flex items-center justify-between text-sm text-gray-500 mb-4 pb-4 border-b border-gray-200">
            <span className="flex items-center">
              <FaClock className="mr-2 text-indigo-600" />
              <span className="font-medium">{quiz.timer} min</span>
            </span>
            <span className="flex items-center">
              <FaUser className="mr-2 text-purple-600" />
              <span className="font-medium">{quiz.createdBy?.username}</span>
            </span>
          </div>

          {/* CTA Button */}
          <button className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold py-3 px-6 rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 transform group-hover:scale-105 flex items-center justify-center">
            <FaPlay className="mr-2" />
            {attempted ? "Retake Quiz" : "Start Quiz"}
          </button>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-indigo-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading quizzes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 py-8">
      {/* Hero Section */}
      <div className="mb-12">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-800 mb-4">
            Explore{" "}
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Quizzes
            </span>
          </h1>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Test your knowledge with our curated collection of quizzes
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto">
          <div className="relative">
            <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg" />
            <input
              type="text"
              placeholder="Search quizzes by title, description, or author..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-white border-2 border-gray-200 rounded-2xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent shadow-lg transition-all duration-200"
            />
          </div>
        </div>

        {/* Results Count */}
        <div className="text-center mt-6">
          <p className="text-gray-600">
            {filteredQuizzes.length}{" "}
            {filteredQuizzes.length === 1 ? "quiz" : "quizzes"} available
          </p>
        </div>
      </div>

      {/* Quiz Grid */}
      {filteredQuizzes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredQuizzes.map((quiz) => (
            <QuizCard key={quiz._id} quiz={quiz} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20">
          <div className="bg-white rounded-2xl p-12 shadow-lg max-w-md mx-auto">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">
              No quizzes found
            </h3>
            <p className="text-gray-600 mb-6">
              {searchTerm
                ? `No results for "${searchTerm}"`
                : "No quizzes available yet"}
            </p>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Clear Search
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
