import React from "react";
import { useLocation, Link, Navigate } from "react-router-dom";

const PublicQuizResult = () => {
  const location = useLocation();
  const { score, total } = location.state || {};

  if (score === undefined || total === undefined) {
    return <Navigate to="/" />;
  }

  const percentage = Math.round((score / total) * 100);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 to-purple-800 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full text-center relative overflow-hidden">
        {/* Background confetti effect placeholder */}
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-500 via-yellow-500 to-green-500"></div>

        <div className="mb-8">
          <div
            className={`w-32 h-32 rounded-full mx-auto flex items-center justify-center text-5xl mb-6 shadow-xl ${
              percentage >= 80
                ? "bg-green-100 text-green-600"
                : percentage >= 50
                  ? "bg-yellow-100 text-yellow-600"
                  : "bg-red-100 text-red-600"
            }`}
          >
            {percentage}%
          </div>
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">
            {percentage >= 80
              ? "Excellent!"
              : percentage >= 50
                ? "Great Job!"
                : "Good Try!"}
          </h1>
          <p className="text-gray-500 text-lg">You scored</p>
        </div>

        <div className="bg-gray-50 rounded-2xl p-6 mb-8 border border-gray-100">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-600 font-medium">Correct Answers</span>
            <span className="text-gray-900 font-bold text-xl">{score}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-600 font-medium">Total Questions</span>
            <span className="text-gray-900 font-bold text-xl">{total}</span>
          </div>
        </div>

        <p className="text-sm text-gray-400 mb-8">
          Thank you for participating! You can close this window now.
        </p>
      </div>
    </div>
  );
};

export default PublicQuizResult;
