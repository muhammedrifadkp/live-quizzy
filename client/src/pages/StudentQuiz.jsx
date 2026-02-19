import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { socket } from "../socket";
import { apiConnector } from "../services/apiConnector";
import toast from "react-hot-toast";

const StudentQuiz = () => {
  // If accessing via /live/:code, we have code. Else via /live/join we might need input.
  const { code } = useParams();
  const navigate = useNavigate();

  const [step, setStep] = useState(code ? "join" : "code_input"); // code_input -> join -> waiting -> active -> result
  const [sessionCode, setSessionCode] = useState(code || "");
  const [name, setName] = useState("");
  const [status, setStatus] = useState("waiting");
  const [participants, setParticipants] = useState([]); // List of students joined

  // Quiz Data
  const [quizData, setQuizData] = useState(null); // The quiz object
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState({}); // { questionId: optionIndex }
  const [finished, setFinished] = useState(false);

  // Initial setup if code is present
  useEffect(() => {
    if (code) {
      setSessionCode(code);
      setStep("join");
    }
  }, [code]);

  // Socket listeners
  useEffect(() => {
    socket.on("connect", () => {
      console.log("Connected to socket");
    });

    socket.on("quiz_started", () => {
      toast.success("Quiz has started!");
      setStatus("active");
      setStep("active");
    });

    socket.on("student_joined", (student) => {
      setParticipants((prev) => {
        if (prev.find((p) => p.name === student.name)) return prev;
        return [...prev, { name: student.name }];
      });
    });

    socket.on("student_finished", (data) => {
      // Might receive this if we are broadcasting to everyone or just teacher
      // We ignore unless it's us? Actually socket.io broadcasts to all in room usually
      // if we used io.to(room). But we only care about "quiz_started".
    });

    return () => {
      socket.off("connect");
      socket.off("quiz_started");
      socket.off("student_joined");
      socket.off("student_finished");
    };
  }, []);

  // Join Session Logic
  const joinSession = async (codeToJoin, nameToJoin) => {
    if (!nameToJoin || !codeToJoin)
      return toast.error("Please fill all fields");

    const toastId = toast.loading("Joining session...");
    try {
      // 1. Join Session API
      const response = await apiConnector("POST", "/sessions/join", {
        code: codeToJoin,
        name: nameToJoin,
      });

      if (response.data.success) {
        const session = response.data.session;

        // Save to local storage for refresh
        localStorage.setItem(
          "live_quiz_session",
          JSON.stringify({ sessionCode: codeToJoin, name: nameToJoin }),
        );

        // Fetch Quiz Data
        const quizId = session.quiz;
        const quizRes = await apiConnector("GET", `/public/quizzes/${quizId}`);

        if (quizRes.data.success) {
          setQuizData(quizRes.data.data);
        }

        // Initialize participants list
        if (session.participants) {
          setParticipants(session.participants);
        }

        // RESTORE STATE from session
        const myParticipant = session.participants.find(
          (p) => p.name === nameToJoin,
        );
        if (myParticipant) {
          setScore(myParticipant.score || 0);

          // Restore answers map
          const restoredAnswers = {};
          myParticipant.answers.forEach((ans) => {
            restoredAnswers[ans.questionId] = ans.selectedOption;
          });
          setAnswers(restoredAnswers);

          // Restore Question Index
          if (myParticipant.completedAt) {
            setFinished(true);
            setStep("result");
          } else {
            setCurrentQuestionIndex(myParticipant.answers.length);
          }
        }

        // 2. Connect socket
        if (!socket.connected) socket.connect();
        socket.emit("join_session", {
          sessionCode: codeToJoin,
          name: nameToJoin,
        });

        if (session.status === "active" && !myParticipant?.completedAt) {
          setStatus("active");
          setStep("active");
          toast.success("Joined live quiz!");
        } else if (myParticipant?.completedAt) {
          setStep("result");
        } else {
          setStep("waiting");
          toast.success(`Welcome ${nameToJoin}, waiting for teacher...`);
        }
      }
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Failed to join");
      // If invalid session, clear storage
      if (error?.response?.status === 404 || error?.response?.status === 400) {
        localStorage.removeItem("live_quiz_session");
      }
    } finally {
      toast.dismiss(toastId);
    }
  };

  // Check localStorage for existing session & Auto-Join
  useEffect(() => {
    const stored = localStorage.getItem("live_quiz_session");
    if (stored) {
      const { sessionCode: sCode, name: sName } = JSON.parse(stored);
      // Pre-fill state
      setSessionCode(sCode);
      setName(sName);

      // Auto-join if we are fresh on the page
      // We can check if we are already in a step other than code_input or join
      // But step is initialized to 'join' or 'code_input'.
      // Only auto-join if we haven't joined yet.
      // We can use a ref or just check if step is default.
      joinSession(sCode, sName);
    }
  }, []); // Run once on mount

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    joinSession(sessionCode, name);
  };

  const handleAnswer = (optionIndex) => {
    if (!quizData) return;
    const question = quizData.questions[currentQuestionIndex];

    // Save locally for UI feedback (selected state) causes re-render?
    // We aren't really using 'answers' state for UI yet but good to have
    setAnswers((prev) => ({ ...prev, [question._id]: optionIndex }));

    // Emit to server (no isCorrect sent)
    socket.emit("submit_answer", {
      sessionCode,
      studentName: name,
      questionId: question._id,
      selectedOption: optionIndex,
    });

    // Next question or finish
    if (currentQuestionIndex < quizData.questions.length - 1) {
      setTimeout(() => setCurrentQuestionIndex((prev) => prev + 1), 500);
    } else {
      setFinished(true);
      setStep("result");
      // Final emit
      socket.emit("finish_quiz", {
        sessionCode,
        studentName: name,
      });
    }
  };

  // Listen for my own score updates?
  // Teacher gets "new_answer" with updatedScore.
  // Student should also listen if we want to show real score.
  useEffect(() => {
    socket.on("new_answer", (data) => {
      if (data.studentName === name) {
        setScore(data.updatedScore);
      }
    });
    return () => socket.off("new_answer");
  }, [name]);

  if (step === "code_input") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
          <h1 className="text-3xl font-bold text-center mb-6 text-gray-800">
            Join Quiz
          </h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setStep("join");
            }}
          >
            <div className="mb-6">
              <label className="block text-gray-700 font-bold mb-2">
                Session Code
              </label>
              <input
                type="text"
                value={sessionCode}
                onChange={(e) => setSessionCode(e.target.value.toUpperCase())}
                autoComplete="off"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center text-2xl tracking-widest uppercase font-mono"
                placeholder="ABC123"
                required
              />
            </div>
            <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl transition duration-200">
              Next
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (step === "join") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
          <h1 className="text-2xl font-bold text-center mb-2 text-gray-800">
            Enter Your Name
          </h1>
          <p className="text-center text-gray-500 mb-6">
            Joining Session:{" "}
            <span className="font-mono font-bold text-indigo-600">
              {sessionCode}
            </span>
          </p>
          <form onSubmit={handleJoinSubmit}>
            <div className="mb-6">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-lg"
                placeholder="Your Name"
                required
              />
            </div>
            <button className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-xl transition duration-200">
              Join Quiz
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (step === "waiting") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left: Quiz Info */}
          <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100 flex flex-col justify-center text-center md:text-left">
            <div className="mb-6">
              <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">
                Live Session
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-4 leading-tight">
              {quizData?.title || "Quiz Title"}
            </h1>
            <p className="text-gray-500 text-lg mb-8 leading-relaxed">
              {quizData?.description ||
                "Get ready to test your knowledge! The host will start the quiz shortly."}
            </p>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <span className="block text-2xl font-bold text-gray-800 mb-1">
                  {quizData?.questions?.length || 0}
                </span>
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                  Questions
                </span>
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <span className="block text-2xl font-bold text-gray-800 mb-1">
                  {quizData?.timer || "N/A"}m
                </span>
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                  Duration
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center md:justify-start gap-3">
              <div className="flex -space-x-2">
                {participants.slice(0, 3).map((p, i) => (
                  <div
                    key={i}
                    className={`w-10 h-10 rounded-full border-2 border-white flex items-center justify-center text-xs font-bold text-white ${["bg-red-500", "bg-green-500", "bg-blue-500"][i % 3]}`}
                  >
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                ))}
              </div>
              <p className="text-sm font-medium text-gray-500">
                <span className="text-indigo-600 font-bold">
                  {participants.length}
                </span>{" "}
                students joined
              </p>
            </div>
          </div>

          {/* Right: Waiting Animation & List */}
          <div className="bg-indigo-600 rounded-3xl shadow-xl p-8 text-white flex flex-col relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -translate-y-1/2 translate-x-1/2"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-white opacity-5 rounded-full translate-y-1/2 -translate-x-1/2"></div>

            <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-6 animate-pulse">
                <span className="text-4xl">⏳</span>
              </div>
              <h2 className="text-2xl font-bold mb-2">Waiting for Host</h2>
              <p className="text-indigo-200 mb-8">
                Sit tight, {name}! We'll start soon.
              </p>
            </div>

            {/* Participant List Scroll (limit height) */}
            <div className="relative z-10 bg-white/10 backdrop-blur-md rounded-2xl p-4 h-48 overflow-y-auto custom-scrollbar">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-200 mb-3 sticky top-0 bg-indigo-600/0">
                Joined Students
              </h3>
              <div className="space-y-2">
                {participants.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 bg-white/10 p-2 rounded-lg"
                  >
                    <span className="w-2 h-2 rounded-full bg-green-400"></span>
                    <span className="font-medium text-sm truncate">
                      {p.name}
                    </span>
                    {p.name === name && (
                      <span className="ml-auto text-xs bg-indigo-500 px-2 py-0.5 rounded text-white">
                        You
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === "active" && quizData) {
    const question = quizData.questions[currentQuestionIndex];
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-2xl mx-auto">
          {/* Progress */}
          <div className="mb-6 flex justify-between items-end">
            <div>
              <span className="text-sm text-gray-500 uppercase font-bold tracking-wider">
                Question {currentQuestionIndex + 1} of{" "}
                {quizData.questions.length}
              </span>
              <div className="h-2 w-full bg-gray-200 rounded-full mt-2 w-64 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all duration-500"
                  style={{
                    width: `${((currentQuestionIndex + 1) / quizData.questions.length) * 100}%`,
                  }}
                ></div>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs text-gray-400">Score</span>
              <p className="font-bold text-indigo-600 text-xl">{score}</p>
            </div>
          </div>

          {/* Question Card */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="p-8">
              <h3 className="text-xl font-bold text-gray-800 leading-relaxed mb-8">
                {question.questionText}
              </h3>

              <div className="space-y-3">
                {question.options.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(idx)}
                    className="w-full text-left p-4 rounded-xl border-2 border-gray-100 hover:border-indigo-600 hover:bg-indigo-50 transition-all group group-hover:shadow-md"
                  >
                    <span className="inline-block w-8 h-8 rounded-full bg-gray-100 text-gray-600 text-center leading-8 font-bold mr-3 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-gray-700 font-medium">
                      {opt.text}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === "result") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-10 max-w-md w-full text-center">
          <div className="text-6xl mb-4">🏆</div>
          <h2 className="text-3xl font-black text-gray-800 mb-2">
            Quiz Completed!
          </h2>
          <p className="text-gray-500 mb-8">Great job, {name}</p>

          <div className="bg-gray-50 rounded-2xl p-6 mb-8">
            <p className="text-sm text-gray-400 uppercase tracking-wide font-bold mb-1">
              Total Score
            </p>
            <p className="text-5xl font-black text-indigo-600">
              {score}
              {quizData ? ` / ${quizData.questions.length}` : ""}
            </p>
          </div>

          <button
            onClick={() => navigate("/")}
            className="w-full bg-gray-900 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-xl transform transition hover:-translate-y-1"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return <div>Loading...</div>;
};

export default StudentQuiz;
