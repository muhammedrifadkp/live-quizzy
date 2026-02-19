// const quizController = require("../controllers/quizController");
// const sessionController = require("../controllers/sessionController");

module.exports = (io) => {
  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Teacher joins a session room to monitor it
    socket.on("teacher_join", (sessionCode) => {
        socket.join(sessionCode);
        console.log(`Teacher joined session: ${sessionCode}`);
    });

    // Student joins a session
    socket.on("join_session", async ({ sessionCode, name }) => {
      // In a real app, you might validate the session here or just trust the client 
      // if they already validated via API. For now, we join the room.
      socket.join(sessionCode);
      
      // Notify everyone in the room (especially teacher) that a new student joined
      // We could also pass db ID if we have it, but for now just name
      io.to(sessionCode).emit("student_joined", { name, socketId: socket.id });
      
      console.log(`Student ${name} joined session ${sessionCode}`);
    });

    // Teacher starts the quiz
    socket.on("start_quiz", async (sessionCode) => {
      // Update DB status to active (this might be done via API, but socket is faster for signaling)
      // For safety, we can call the controller or just emit events. 
      // Ideally calls specific controller method if needed, but for MVP just emit.
      io.to(sessionCode).emit("quiz_started");
      console.log(`Quiz started for session ${sessionCode}`);
    });

    // Student submits an answer
    socket.on("submit_answer", async ({ sessionCode, studentName, questionId, selectedOption }) => {
        try {
            const question = await require("../models/Question").findById(questionId);
            if (!question) return;

            const isCorrect = question.options[selectedOption]?.isCorrect || false;

            // Update user score in DB
            const QuizSession = require("../models/QuizSession");
            
            // We need to atomic update the specific participant
            // This is a bit complex with standard updateOne for nested arrays with dynamic fields
            // Simpler to find, update, save for now or use arrayfilters
            
            const session = await QuizSession.findOne({ sessionCode });
            if(session) {
                const participant = session.participants.find(p => p.name === studentName);
                if(participant) {
                    participant.score += (isCorrect ? 1 : 0);
                    participant.answers.push({
                        questionId,
                        selectedOption, // storing index
                    });
                    await session.save();
                    
                    // Emit to teacher (and student if needed)
                    io.to(sessionCode).emit("new_answer", {
                        studentName,
                        questionId,
                        isCorrect,
                        updatedScore: participant.score
                    });
                }
            }

        } catch (error) {
            console.error("Socket answer error", error);
        }
    });
    
    // Student finishes quiz
    socket.on("finish_quiz", async ({ sessionCode, studentName }) => {
         const QuizSession = require("../models/QuizSession");
          const session = await QuizSession.findOne({ sessionCode });
           if(session) {
                const participant = session.participants.find(p => p.name === studentName);
                if(participant) {
                    participant.completedAt = new Date();
                    await session.save();
                    io.to(sessionCode).emit("student_finished", { studentName, score: participant.score });
                }
           }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected", socket.id);
      // Ideally we'd know WHICH session and notify, but we'd need to track socket->session mapping
    });
  });
};
