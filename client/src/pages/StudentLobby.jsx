import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import toast from "react-hot-toast";

const StudentLobby = () => {
  const { code } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket();

  const [participants, setParticipants] = useState([]);
  const { participantId, studentName, quizTitle } = location.state || {};

  useEffect(() => {
    if (!participantId || !studentName) {
      toast.error("Invalid session data");
      navigate(`/join/${code}`);
      return;
    }

    if (!isConnected || !socket) {
      return;
    }

    // Listen for new participants joining
    socket.on("participant-joined", (data) => {
      setParticipants(data.participants);
    });

    // Listen for quiz start
    socket.on("quiz-started", (data) => {
      toast.success("Quiz is starting!");
      navigate(`/student/quiz/${code}`, {
        state: {
          participantId,
          studentName,
          questions: data.questions,
          timer: data.timer,
          shuffleQuestions: data.shuffleQuestions,
        },
      });
    });

    // Listen for errors
    socket.on("error", (error) => {
      toast.error(error.message);
    });

    return () => {
      socket.off("participant-joined");
      socket.off("quiz-started");
      socket.off("error");
    };
  }, [socket, isConnected, participantId, studentName, code, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
      <div className="max-w-2xl mx-auto pt-8">
        <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="text-6xl mb-4 animate-bounce">⏳</div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              Waiting for Teacher
            </h1>
            <p className="text-gray-600 text-lg">{quizTitle}</p>
            <div className="mt-4 inline-block bg-indigo-100 px-6 py-2 rounded-full">
              <span className="text-sm text-gray-600">Session: </span>
              <span className="text-lg font-bold text-indigo-600">
                {code?.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Student Info */}
          <div className="bg-gradient-to-r from-purple-100 to-pink-100 rounded-2xl p-6 mb-8">
            <p className="text-center text-gray-700">
              <span className="text-sm">You're joining as</span>
              <br />
              <span className="text-2xl font-bold text-purple-700">
                {studentName}
              </span>
            </p>
          </div>

          {/* Waiting Message */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse"></div>
              <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse delay-75"></div>
              <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse delay-150"></div>
            </div>
            <p className="text-gray-600 text-lg">
              The teacher will start the quiz soon...
            </p>
            <p className="text-sm text-gray-500 mt-2">
              Please wait. Don't close this page!
            </p>
          </div>

          {/* Participants Count */}
          {participants.length > 0 && (
            <div className="bg-gray-50 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-gray-700 mb-4 text-center">
                👥 Students in Lobby ({participants.length})
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-60 overflow-y-auto">
                {participants.map((participant, index) => (
                  <div
                    key={participant.id}
                    className="bg-white px-4 py-2 rounded-lg text-center shadow-sm"
                  >
                    <span className="text-sm text-gray-700">
                      {participant.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Connection Status */}
          {!isConnected && (
            <div className="mt-6 bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
              <p className="text-amber-700 text-sm">
                ⚠️ Reconnecting to server...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentLobby;
