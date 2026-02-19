import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { socket } from "../socket";
import { apiConnector } from "../services/apiConnector";
import toast from "react-hot-toast";
import DashboardLayout from "../components/DashboardLayout";
import QRCode from "react-qr-code";

const TeacherLiveQuiz = () => {
  const { id: quizId } = useParams();
  const { token } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initSession = async () => {
      try {
        // 1. Create a session for this quiz
        // In a real app, you might check if one exists or allow picking one.
        // Here we create a new one every time "Start Live" is clicked for simplicity
        // or we could check if active one exists.
        // Let's create new.
        const response = await apiConnector(
          "POST",
          "/sessions",
          { quizId },
          {
            Authorization: `Bearer ${token}`,
          },
        );

        if (response.data.success) {
          const newSession = response.data.session;
          setSession(newSession);
          setParticipants(newSession.participants || []); // should be empty initially

          // 2. Connect socket
          if (!socket.connected) {
            socket.connect();
          }

          // 3. Join teacher room
          socket.emit("teacher_join", newSession.sessionCode);

          // 4. Setup listeners
          socket.on("student_joined", (student) => {
            toast(`${student.name} joined!`, { icon: "👋" });
            setParticipants((prev) => {
              // Avoid duplicates if needed, though Set is better
              if (prev.find((p) => p.name === student.name)) return prev;
              return [...prev, { name: student.name, score: 0 }];
            });
          });

          socket.on("student_finished", (data) => {
            toast.success(
              `${data.studentName} finished with score: ${data.score}`,
            );
            setParticipants((prev) =>
              prev.map((p) =>
                p.name === data.studentName
                  ? { ...p, score: data.score, completed: true }
                  : p,
              ),
            );
          });

          socket.on("new_answer", (data) => {
            // Optional: update live score if we calculate it on fly
            // For now we trust student_finished for final score OR
            // compute it here if we know points per question.
            // Let's just track they are active.
          });
        }
      } catch (error) {
        console.error("Failed to init session", error);
        toast.error("Could not start live session");
        navigate("/dashboard");
      } finally {
        setLoading(false);
      }
    };

    if (token && quizId) {
      initSession();
    }

    return () => {
      socket.off("student_joined");
      socket.off("student_finished");
      socket.off("new_answer");
      // Do not disconnect socket entirely if used elsewhere,
      // but for this app it's fine or just leave it connected.
    };
  }, [quizId, token, navigate]);

  const handleStartQuiz = async () => {
    if (!session) return;
    try {
      await apiConnector(
        "POST",
        "/sessions/status",
        {
          code: session.sessionCode,
          status: "active",
        },
        { Authorization: `Bearer ${token}` },
      );

      socket.emit("start_quiz", session.sessionCode);
      setSession((prev) => ({ ...prev, status: "active" }));
      toast.success("Quiz Started for all students!");
    } catch (error) {
      console.error("Failed to start quiz", error);
      toast.error("Failed to start quiz");
    }
  };

  // Sort participants by score (desc)
  const sortedParticipants = [...participants].sort(
    (a, b) => (b.score || 0) - (a.score || 0),
  );

  if (loading)
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      </DashboardLayout>
    );

  return (
    <DashboardLayout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        {/* Header - Quiz Info & Joining Details */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-6 text-center">
            🚀 Live Quiz Session
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* Left: Session Code & Share */}
            <div className="flex flex-col items-center md:items-start space-y-6">
              <div className="w-full">
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Session Code
                </p>
                <div
                  className="bg-indigo-50 text-indigo-700 text-5xl font-mono font-bold py-6 px-8 rounded-2xl border-2 border-indigo-100 tracking-widest text-center md:text-left cursor-pointer hover:bg-indigo-100 transition-colors"
                  onClick={() => {
                    navigator.clipboard.writeText(session?.sessionCode);
                    toast.success("Code copied!");
                  }}
                  title="Click to copy"
                >
                  {session?.sessionCode}
                </div>
              </div>

              <div className="w-full">
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Share Link
                </p>
                <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-xl border border-gray-200">
                  <input
                    readOnly
                    value={`${window.location.origin}/live/join/${session?.sessionCode}`}
                    className="flex-1 bg-transparent border-none focus:ring-0 text-gray-600 text-sm font-medium px-2"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `${window.location.origin}/live/join/${session?.sessionCode}`,
                      );
                      toast.success("Link copied!");
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors shadow-sm"
                  >
                    Copy
                  </button>
                </div>
              </div>
            </div>

            {/* Right: QR Code */}
            <div className="flex flex-col items-center justify-center p-6 bg-gray-50 rounded-2xl border border-gray-200 hover:border-indigo-200 transition-colors group">
              <div className="bg-white p-4 rounded-xl shadow-sm mb-3 group-hover:shadow-md transition-all duration-300">
                {session?.sessionCode && (
                  <div
                    style={{
                      height: "auto",
                      margin: "0 auto",
                      maxWidth: 160,
                      width: "100%",
                    }}
                  >
                    <QRCode
                      size={256}
                      style={{
                        height: "auto",
                        maxWidth: "100%",
                        width: "100%",
                      }}
                      value={`${window.location.origin}/live/join/${session?.sessionCode}`}
                      viewBox={`0 0 256 256`}
                    />
                  </div>
                )}
              </div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide group-hover:text-indigo-500 transition-colors">
                Scan to Join
              </p>
            </div>
          </div>

          {session?.status === "waiting" && (
            <div className="mt-8">
              <button
                onClick={handleStartQuiz}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xl font-bold py-4 px-12 rounded-full shadow-xl transform transition hover:scale-105 active:scale-95"
              >
                🚀 Start Quiz
              </button>
              <p className="text-gray-500 mt-4 animate-pulse">
                Waiting for students to join...
              </p>
            </div>
          )}

          {session?.status === "active" && (
            <div className="mt-8 px-6 py-3 bg-green-100 text-green-800 rounded-full inline-block font-bold items-center">
              <span className="mr-2">●</span> Live now
            </div>
          )}
        </div>

        {/* Leaderboard / participants */}
        <div className="grid grid-cols-1 gap-6">
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                👥 Students{" "}
                <span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-1 rounded-full">
                  {participants.length}
                </span>
              </h2>
            </div>
            <div className="p-6">
              {participants.length === 0 ? (
                <div className="text-center py-12 text-gray-400 italic">
                  No students have joined yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {sortedParticipants.map((p, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-4 rounded-xl bg-white border border-gray-100 hover:border-indigo-100 hover:shadow-md transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`
                                                    w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg
                                                    ${
                                                      idx === 0
                                                        ? "bg-yellow-100 text-yellow-600"
                                                        : idx === 1
                                                          ? "bg-gray-100 text-gray-600"
                                                          : idx === 2
                                                            ? "bg-orange-100 text-orange-600"
                                                            : "bg-indigo-50 text-indigo-600"
                                                    }
                                                 `}
                        >
                          {idx + 1}
                        </div>
                        <div>
                          <p className="font-bold text-gray-800 text-lg">
                            {p.name}
                          </p>
                          <p className="text-xs text-gray-400">
                            {p.completed ? "Finished" : "In Progress"}
                          </p>
                        </div>
                      </div>
                      <div className="text-2xl font-black text-indigo-600">
                        {p.score || 0}{" "}
                        <span className="text-sm text-gray-400 font-normal">
                          pts
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TeacherLiveQuiz;
