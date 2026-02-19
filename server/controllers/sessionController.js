const QuizSession = require("../models/QuizSession");
const Quiz = require("../models/Quiz");
const User = require("../models/User");
const nanoid = require("nanoid");

exports.createSession = async (req, res) => {
  try {
    const { quizId } = req.body;
    const userId = req.user.id; 

    // Check if there is already an active or waiting session for this quiz by this teacher
    const existingSession = await QuizSession.findOne({ 
        quiz: quizId, 
        teacher: userId,
        status: { $in: ["waiting", "active"] }
    });

    if (existingSession) {
        return res.status(200).json({
            success: true,
            message: "Existing session found",
            session: existingSession,
        });
    }

    // Generate a short unique 6-char code
    const { customAlphabet } = require('nanoid'); 
    const nanoid = customAlphabet('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 6);
    const sessionCode = nanoid();

    const newSession = await QuizSession.create({
      quiz: quizId,
      teacher: userId,
      sessionCode: sessionCode,
      status: "waiting",
    });

    return res.status(201).json({
      success: true,
      message: "Session created successfully",
      session: newSession,
    });
  } catch (error) {
    console.error("Error creating session:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

exports.getSession = async (req, res) => {
    try {
        const { code } = req.params;
        const session = await QuizSession.findOne({ sessionCode: code })
            .populate("quiz")
            .populate("participants");
        
        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Session not found"
            });
        }

        return res.status(200).json({
            success: true,
            session
        });

    } catch (error) {
        console.error("Error fetching session:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
}


exports.joinSession = async (req, res) => {
    try {
        const { code, name } = req.body;
        
        const session = await QuizSession.findOne({ sessionCode: code });
        if(!session) {
             return res.status(404).json({
                success: false,
                message: "Session not found"
            });
        }
        
        if (session.status === 'ended') {
             return res.status(400).json({
                success: false,
                message: "Session has ended"
            });
        }

        // Check if user already exists in participants
        const existingParticipant = session.participants.find(p => p.name === name);
        
        // Prevent joining if active and not already a participant
        if (!existingParticipant && session.status === 'active') {
             return res.status(400).json({
                success: false,
                message: "Quiz has already started"
            });
        }

        if (!existingParticipant) {
             session.participants.push({ name });
             await session.save();
        }

        return res.status(200).json({
            success: true,
            message: "Joined successfully",
            session
        });

    } catch (error) {
        console.error("Error joining session:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
}

exports.updateSessionStatus = async (req, res) => {
    try {
        const { code, status } = req.body;
        const session = await QuizSession.findOne({ sessionCode: code });
        if(!session) {
            return res.status(404).json({ success: false, message: "Session not found" });
        }
        
        if(session.teacher.toString() !== req.user.id) {
             return res.status(403).json({ success: false, message: "Unauthorized" });
        }

        session.status = status;
        if(status === 'active') session.startedAt = new Date();
        if(status === 'ended') session.endedAt = new Date();
        
        await session.save();
        
        return res.status(200).json({ success: true, message: "Status updated" });
    } catch (error) {
        console.error("Error updating status:", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}
