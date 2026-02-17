import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getSessionByCode } from "../services/sessionService";
import { useSocket } from "../context/SocketContext";
import toast from "react-hot-toast";

const JoinSession = () => {
  const { code } = useParams();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket();

  const [studentName, setStudentName] = useState("");
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const response = await getSessionByCode(code);
        if (response.success) {
          setSession(response.data);

          if (response.data.status === "ended") {
            toast.error("This session has already ended");
          } else if (response.data.status === "active") {
            toast.error("This session has already started");
          }
        }
      } catch (error) {
        toast.error(error.response?.data?.message || "Invalid session code");
        setTimeout(() => navigate("/"), 2000);
      } finally {
        setLoading(false);
      }
    };

    if (code) {
      fetchSession();
    }
  }, [code, navigate]);

  const handleJoin = () => {
    if (!studentName.trim()) {
      toast.error("Please enter your name");
      return;
    }

    if (!isConnected) {
      toast.error("Connection not established. Please wait...");
      return;
    }

    setJoining(true);

    // Emit join-session event
    socket.emit("join-session", {
      sessionCode: code.toUpperCase(),
      studentName: studentName.trim(),
    });

    // Listen for success
    socket.once("joined-session", (data) => {
      toast.success("Joined successfully!");
      // Navigate to lobby with participant data
      navigate(`/student/lobby/${code}`, {
        state: {
          participantId: data.participantId,
          studentName: studentName.trim(),
          quizTitle: data.quizTitle,
        },
      });
    });

    // Listen for errors
    socket.once("error", (error) => {
      toast.error(error.message);
      setJoining(false);
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading session...</p>
        </div>
      </div>
    );
  }

  if (!session || session.status === "ended") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-pink-100">
        <div className="bg-white p-8 rounded-2xl shadow-xl text-center max-w-md">
          <div className="text-6xl mb-4">❌</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Session Unavailable
          </h2>
          <p className="text-gray-600">This session has ended or is invalid.</p>
        </div>
      </div>
    );
  }

  if (session.status === "active") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-yellow-50 to-orange-100">
        <div className="bg-white p-8 rounded-2xl shadow-xl text-center max-w-md">
          <div className="text-6xl mb-4">⏰</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Session Already Started
          </h2>
          <p className="text-gray-600">
            This quiz has already begun. Please contact your teacher.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-indigo-100 p-4">
      <div className="bg-white p-8 md:p-12 rounded-3xl shadow-2xl max-w-md w-full">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🎯</div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Join Quiz</h1>
          <p className="text-gray-600">{session.quiz.title}</p>
          <div className="mt-4 inline-block bg-indigo-100 px-6 py-2 rounded-full">
            <span className="text-sm text-gray-600">Session Code: </span>
            <span className="text-lg font-bold text-indigo-600">
              {code.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Your Name
            </label>
            <input
              type="text"
              id="name"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleJoin()}
              placeholder="Enter your name"
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none transition-colors"
              disabled={joining}
              autoFocus
            />
          </div>

          <button
            onClick={handleJoin}
            disabled={joining || !isConnected}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:from-indigo-700 hover:to-purple-700 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
          >
            {joining ? (
              <span className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Joining...
              </span>
            ) : (
              "Join Quiz"
            )}
          </button>

          {!isConnected && (
            <p className="text-sm text-amber-600 text-center">
              Connecting to server...
            </p>
          )}

          <div className="text-center text-sm text-gray-500 mt-4">
            <p>Teacher: {session.teacher.username}</p>
            <p className="mt-1">{session.participantCount} student(s) joined</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JoinSession;
