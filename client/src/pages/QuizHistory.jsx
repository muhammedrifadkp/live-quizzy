import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { apiConnector } from "../services/apiConnector";

const QuizHistory = () => {
  const { token } = useSelector((state) => state.auth);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await apiConnector("GET", "/teacher/history", null, {
          Authorization: `Bearer ${token}`,
        });
        console.log("Teacher History:", response);
        if (response?.data?.success) {
          setHistory(response.data.data);
        }
      } catch (error) {
        console.error("Error fetching history:", error);
        toast.error("Failed to load history");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [token]);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Quiz History</h1>
            <p className="text-gray-500">
              Overview of all your quizzes and student performance.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              {history.length === 0 ? (
                <div className="p-12 text-center text-gray-500">
                  No history found. Create quizzes and share them to see results
                  here.
                </div>
              ) : (
                <table className="w-full text-left">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-4 font-semibold text-gray-700">
                        Quiz Title
                      </th>
                      <th className="px-6 py-4 font-semibold text-gray-700">
                        Created At
                      </th>
                      <th className="px-6 py-4 font-semibold text-gray-700 text-center">
                        Total Attempts
                      </th>
                      <th className="px-6 py-4 font-semibold text-gray-700 text-center">
                        Avg. Score
                      </th>
                      <th className="px-6 py-4 font-semibold text-gray-700 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {history.map((item) => (
                      <tr
                        key={item._id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4 font-medium text-gray-900">
                          {item.title}
                        </td>
                        <td className="px-6 py-4 text-gray-500">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-sm font-medium">
                            {item.totalAttempts}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-700 text-center">
                          {item.avgScore > 0 ? (
                            <span className="text-gray-900 font-semibold">
                              {item.avgScore}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            to={`/analytics/${item._id}`}
                            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 transition-colors inline-block"
                          >
                            View Analytics
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizHistory;
