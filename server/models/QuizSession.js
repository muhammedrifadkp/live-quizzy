const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const participantSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  socketId: {
    type: String,
  },
  joinedAt: {
    type: Date,
    default: Date.now,
  },
  answers: [
    {
      questionId: {
        type: Schema.Types.ObjectId,
        ref: "Question",
        required: true,
      },
      selectedOption: {
        type: Number, // Index of selected option (0, 1, 2, 3)
        required: true,
      },
      answeredAt: {
        type: Date,
        default: Date.now,
      },
    },
  ],
  score: {
    type: Number,
    default: 0,
  },
  completedAt: {
    type: Date,
  },
});

const quizSessionSchema = new mongoose.Schema(
  {
    quiz: {
      type: Schema.Types.ObjectId,
      ref: "Quiz",
      required: true,
    },
    teacher: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    batch: {
      type: Schema.Types.ObjectId,
      ref: "Batch",
    },
    sessionCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    status: {
      type: String,
      enum: ["waiting", "active", "ended"],
      default: "waiting",
    },
    participants: [participantSchema],
    startedAt: {
      type: Date,
    },
    endedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Index for faster lookups by session code
quizSessionSchema.index({ sessionCode: 1 });

module.exports = mongoose.model("QuizSession", quizSessionSchema);
