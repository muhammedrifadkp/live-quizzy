import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createSession } from "../services/sessionService";
import { getBatches } from "../services/batchService";
import toast from "react-hot-toast";
import axios from "axios";

const CreateSession = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [batches, setBatches] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch teacher's quizzes
        const quizzesRes = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/teacher/quizzes`,
          { withCredentials: true },
        );
        setQuizzes(quizzesRes.data.data || []);

        // Fetch teacher's batches
        const batchesRes = await getBatches();
        setBatches(batchesRes.data || []);
      } catch (error) {
        toast.error("Failed to load data");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleCreateSession = async () => {
    if (!selectedQuiz) {
      toast.error("Please select a quiz");
      return;
    }

    setCreating(true);

    try {
      const response = await createSession(selectedQuiz, selectedBatch || null);

      if (response.success) {
        toast.success("Session created successfully!");
        navigate(`/teacher/session/waiting/${response.data._id}`);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create session");
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4">
      <div className="max-w-2xl mx-auto pt-8">
        <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12">
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">🚀</div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              Create Quiz Session
            </h1>
            <p className="text-gray-600">Start a live quiz for your students</p>
          </div>

          <div className="space-y-6">
            {/* Select Quiz */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Quiz *
              </label>
              <select
                value={selectedQuiz}
                onChange={(e) => setSelectedQuiz(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none transition-colors"
                disabled={creating}
              >
                <option value="">Choose a quiz...</option>
                {quizzes.map((quiz) => (
                  <option key={quiz._id} value={quiz._id}>
                    {quiz.title} ({quiz.totalQuestions || 0} questions,{" "}
                    {quiz.timer} min)
                  </option>
                ))}
              </select>
              {quizzes.length === 0 && (
                <p className="text-sm text-amber-600 mt-2">
                  No quizzes available. Create a quiz first!
                </p>
              )}
            </div>

            {/* Select Batch (Optional) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Batch (Optional)
              </label>
              <select
                value={selectedBatch}
                onChange={(e) => setSelectedBatch(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none transition-colors"
                disabled={creating}
              >
                <option value="">No specific batch</option>
                {batches.map((batch) => (
                  <option key={batch._id} value={batch._id}>
                    {batch.name} ({batch.studentCount} students)
                  </option>
                ))}
              </select>
            </div>

            {/* Create Button */}
            <button
              onClick={handleCreateSession}
              disabled={creating || !selectedQuiz}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:from-indigo-700 hover:to-purple-700 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
            >
              {creating ? (
                <span className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Creating Session...
                </span>
              ) : (
                "Create Session"
              )}
            </button>

            {/* Back Button */}
            <button
              onClick={() => navigate(-1)}
              className="w-full bg-gray-100 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-200 transition-colors"
              disabled={creating}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateSession;
