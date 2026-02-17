import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import {
  generateQRCode,
  getSessionParticipants,
} from "../services/sessionService";
import { QRCodeSVG } from "qrcode.react";
import toast from "react-hot-toast";
import axios from "axios";

const SessionWaitingRoom = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket();

  const [session, setSession] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    const fetchSessionData = async () => {
      try {
        // Fetch session details
        const sessionRes = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/sessions/${sessionId}/participants`,
          { withCredentials: true },
        );

        if (sessionRes.data.success) {
          setParticipants(sessionRes.data.data.participants || []);
        }

        // Generate QR code
        const qrRes = await generateQRCode(sessionId);
        if (qrRes.success) {
          setQrData(qrRes.data);
        }

        // Get session info
        const sessionInfoRes = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/sessions/active`,
          { withCredentials: true },
        );

        const currentSession = sessionInfoRes.data.data.find(
          (s) => s._id === sessionId,
        );
        setSession(currentSession);
      } catch (error) {
        toast.error("Failed to load session data");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchSessionData();
  }, [sessionId]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    // Listen for new participants
    socket.on("participant-joined", (data) => {
      setParticipants(data.participants);
      toast.success(`New student joined!`, { duration: 2000 });
    });

    return () => {
      socket.off("participant-joined");
    };
  }, [socket, isConnected]);

  const handleStartQuiz = () => {
    if (participants.length === 0) {
      toast.error("No participants yet!");
      return;
    }

    if (!socket || !isConnected) {
      toast.error("Connection not established");
      return;
    }

    setStarting(true);

    // Emit start-quiz event
    socket.emit("start-quiz", {
      sessionCode: session.sessionCode,
    });

    toast.success("Quiz started!");

    // Navigate to monitoring page
    setTimeout(() => {
      navigate(`/teacher/session/monitor/${sessionId}`);
    }, 1000);
  };

  const handleCopyLink = () => {
    if (qrData?.joinUrl) {
      navigator.clipboard.writeText(qrData.joinUrl);
      toast.success("Link copied to clipboard!");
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
      <div className="max-w-4xl mx-auto pt-8">
        <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">⏳</div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              Waiting Room
            </h1>
            <p className="text-gray-600">{session?.quiz?.title}</p>
          </div>

          {/* Session Code and QR Code */}
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            {/* Session Code */}
            <div className="bg-gradient-to-br from-indigo-100 to-purple-100 rounded-2xl p-6 text-center">
              <p className="text-sm text-gray-600 mb-2">Session Code</p>
              <p className="text-5xl font-bold text-indigo-700 mb-4">
                {session?.sessionCode}
              </p>
              <button
                onClick={handleCopyLink}
                className="bg-white text-indigo-600 px-6 py-2 rounded-lg font-medium hover:bg-indigo-50 transition-colors"
              >
                📋 Copy Join Link
              </button>
            </div>

            {/* QR Code */}
            <div className="bg-gray-50 rounded-2xl p-6 flex flex-col items-center justify-center">
              <p className="text-sm text-gray-600 mb-4">Scan to Join</p>
              {qrData?.joinUrl && (
                <QRCodeSVG value={qrData.joinUrl} size={180} level="H" />
              )}
            </div>
          </div>

          {/* Participants */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
              <span className="mr-2">👥</span>
              Participants ({participants.length})
            </h3>

            {participants.length === 0 ? (
              <div className="bg-gray-50 rounded-2xl p-8 text-center">
                <p className="text-gray-500">Waiting for students to join...</p>
                <p className="text-sm text-gray-400 mt-2">
                  Share the session code or QR code with your students
                </p>
              </div>
            ) : (
              <div className="bg-gray-50 rounded-2xl p-6">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-80 overflow-y-auto">
                  {participants.map((participant, index) => (
                    <div
                      key={participant.id}
                      className="bg-white px-4 py-3 rounded-lg shadow-sm flex items-center space-x-2"
                    >
                      <span className="text-2xl">👤</span>
                      <span className="text-sm font-medium text-gray-700 truncate">
                        {participant.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-4">
            <button
              onClick={handleStartQuiz}
              disabled={starting || participants.length === 0 || !isConnected}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-4 rounded-xl font-semibold text-lg hover:from-green-600 hover:to-emerald-700 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
            >
              {starting
                ? "Starting Quiz..."
                : `Start Quiz (${participants.length} students)`}
            </button>

            <button
              onClick={() => navigate("/teacher/dashboard")}
              className="w-full bg-gray-100 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-200 transition-colors"
              disabled={starting}
            >
              Cancel Session
            </button>
          </div>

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

export default SessionWaitingRoom;
