import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { apiConnector } from "../services/apiConnector";

const QuizAnalytics = () => {
  const { id } = useParams();
  const { token } = useSelector((state) => state.auth);
  const [attempts, setAttempts] = useState([]);
  const [quizTitle, setQuizTitle] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAttempts = async () => {
      try {
        const response = await apiConnector(
          "GET",
          `/quizzes/${id}/attempts`,
          null,
          { Authorization: `Bearer ${token}` },
        );
        console.log("Quiz Attempts:", response);
        if (response?.data?.success) {
          setAttempts(response.data.data);
          setQuizTitle(response.data.quizTitle);
        }
      } catch (error) {
        console.error("Error fetching attempts:", error);
        toast.error("Failed to load analytics");
      } finally {
        setLoading(false);
      }
    };
    fetchAttempts();
  }, [id, token]);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <Link
            to="/dashboard"
            className="text-indigo-600 hover:underline mb-4 inline-block"
          >
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">
            Analytics: {quizTitle}
          </h1>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 font-semibold text-gray-700">
                      Student Name
                    </th>
                    <th className="px-6 py-4 font-semibold text-gray-700">
                      Score
                    </th>
                    <th className="px-6 py-4 font-semibold text-gray-700">
                      Percentage
                    </th>
                    <th className="px-6 py-4 font-semibold text-gray-700">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {attempts.length === 0 ? (
                    <tr>
                      <td
                        colSpan="4"
                        className="px-6 py-8 text-center text-gray-500"
                      >
                        No attempts yet.
                      </td>
                    </tr>
                  ) : (
                    attempts.map((attempt) => {
                      const percentage =
                        Math.round(
                          (attempt.score / attempt.totalQuestions) * 100,
                        ) || 0;
                      return (
                        <tr key={attempt._id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-gray-900 font-medium">
                            {attempt.studentName}
                          </td>
                          <td className="px-6 py-4 text-gray-600">
                            {attempt.score} / {attempt.totalQuestions}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`px-3 py-1 rounded-full text-sm font-medium ${
                                percentage >= 80
                                  ? "bg-green-100 text-green-700"
                                  : percentage >= 50
                                    ? "bg-yellow-100 text-yellow-700"
                                    : "bg-red-100 text-red-700"
                              }`}
                            >
                              {percentage}%
                            </span>
                          </td>
                          <td className="px-6 py-4 text-gray-500">
                            {new Date(attempt.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizAnalytics;
