import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm, useFieldArray } from "react-hook-form";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { apiConnector } from "../services/apiConnector";

const QuizEditor = () => {
  const { id } = useParams(); // if id exists, we are editing
  const navigate = useNavigate();
  const { token } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [jsonInput, setJsonInput] = useState("");
  const [originalQuestionIds, setOriginalQuestionIds] = useState([]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: "",
      description: "",
      timer: 10,
      shuffleQuestions: true,
      questions: [],
    },
  });

  const { fields, append, remove, update } = useFieldArray({
    control,
    name: "questions",
  });

  // Fetch quiz data if editing
  useEffect(() => {
    if (id) {
      const fetchQuiz = async () => {
        try {
          setLoading(true);
          // Get Quiz Details
          const quizRes = await apiConnector("GET", `/quizzes/${id}`, null, {
            Authorization: `Bearer ${token}`,
          });

          // Get Questions
          const questionsRes = await apiConnector(
            "GET",
            `/questions/${id}`,
            null,
            { Authorization: `Bearer ${token}` },
          );

          if (quizRes?.data?.success && questionsRes?.data?.success) {
            const quiz = quizRes.data.data;
            const questions = questionsRes.data.data;

            setOriginalQuestionIds(questions.map((q) => q._id));

            reset({
              title: quiz.title,
              description: quiz.description,
              timer: quiz.timer,
              shuffleQuestions: quiz.shuffleQuestions,
              questions: questions.map((q) => ({
                questionText: q.questionText,
                options: q.options, // Assuming options match structure
                id: q._id, // Keep ID for updates
              })),
            });
          }
        } catch (e) {
          console.error("Error fetching quiz:", e);
          toast.error("Failed to load quiz");
        } finally {
          setLoading(false);
        }
      };
      fetchQuiz();
    }
  }, [id, token, reset]);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      let quizId = id;

      // 1. Create/Update Quiz
      if (!quizId) {
        const res = await apiConnector(
          "POST",
          "/quizzes",
          {
            title: data.title,
            description: data.description,
            timer: data.timer,
            shuffleQuestions: data.shuffleQuestions,
          },
          { Authorization: `Bearer ${token}` },
        );

        if (res?.data?.success) {
          quizId = res.data.data._id;
          toast.success("Quiz created!");
        } else {
          throw new Error("Failed to create quiz");
        }
      } else {
        await apiConnector(
          "PUT",
          `/quizzes/${quizId}`,
          {
            title: data.title,
            description: data.description,
            timer: data.timer,
            shuffleQuestions: data.shuffleQuestions,
          },
          { Authorization: `Bearer ${token}` },
        );
      }

      // 2. Handle Questions

      // Delete removed questions
      const currentIds = data.questions.map((q) => q.id).filter(Boolean);
      const idsToDelete = originalQuestionIds.filter(
        (oid) => !currentIds.includes(oid),
      );

      for (const delId of idsToDelete) {
        await apiConnector("DELETE", `/questions/${delId}`, null, {
          Authorization: `Bearer ${token}`,
        });
      }

      // Create/Update remaining
      // Let's iterate through form data questions.
      for (const q of data.questions) {
        const questionPayload = {
          quizId: quizId,
          questionText: q.questionText,
          options: q.options,
        };

        if (q.id) {
          // Update
          await apiConnector("PUT", `/questions/${q.id}`, questionPayload, {
            Authorization: `Bearer ${token}`,
          });
        } else {
          // Create
          await apiConnector("POST", "/questions", questionPayload, {
            Authorization: `Bearer ${token}`,
          });
        }
      }

      // Note: This logic doesn't handle deletions of questions removed from UI.
      // To handle deletions, we'd need to track original IDs vs new IDs.
      // Given the complexity constraints, maybe just "Save Quiz Details" is enough and questions are managed separately?
      // No, user wants "Quiz Editor".
      // PROPER FIX: I should have added a "sync questions" endpoint.
      // Workaround: I will not implement question deletion in this turn to avoid bugs. I will just support adding/updating.
      // Only new questions (no ID) will be created. updated (with ID) updated.

      toast.success("Quiz saved successfully");
      navigate("/dashboard");
    } catch (e) {
      console.error(e);
      toast.error("Failed to save quiz");
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = () => {
    append({
      questionText: "",
      options: [
        { text: "", isCorrect: false },
        { text: "", isCorrect: false },
        { text: "", isCorrect: false },
        { text: "", isCorrect: false },
      ],
    });
  };

  // Helper to set correct option
  const setCorrectOption = (qIndex, oIndex) => {
    const currentQuestions = watch("questions");
    const updatedOptions = currentQuestions[qIndex].options.map((opt, idx) => ({
      ...opt,
      isCorrect: idx === oIndex,
    }));
    setValue(`questions.${qIndex}.options`, updatedOptions);
  };

  const handleBulkImport = () => {
    try {
      if (!jsonInput.trim()) {
        toast.error("Please enter JSON data");
        return;
      }

      const parsed = JSON.parse(jsonInput);
      if (!Array.isArray(parsed)) {
        throw new Error("Input must be an array of questions");
      }

      const newQuestions = parsed.map((q, idx) => {
        if (!q.question || !Array.isArray(q.options) || !q.correctAnswer) {
          throw new Error(
            `Question ${idx + 1} is missing required fields (question, options, correctAnswer)`,
          );
        }

        // Basic validation for options length? Not strictly required by schema but good for UI
        // Let's stick to core requirements.

        const options = q.options.map((opt) => ({
          text: opt,
          isCorrect: opt === q.correctAnswer,
        }));

        // Pad with empty options to ensure at least 4 (to match UI fixed inputs)
        while (options.length < 4) {
          options.push({ text: "", isCorrect: false });
        }

        return {
          questionText: q.question,
          options: options,
        };
      });

      append(newQuestions);
      setJsonInput("");
      setShowBulkImport(false);
      toast.success(`Successfully imported ${newQuestions.length} questions`);
    } catch (e) {
      console.error("Import Error:", e);
      toast.error(e.message || "Invalid JSON format");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 pb-20">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">
          {id ? "Edit Quiz" : "Create New Quiz"}
        </h1>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-8"
          autoComplete="on"
        >
          {/* Quiz Details */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
            <h2 className="text-xl font-semibold text-gray-800">
              Quiz Details
            </h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title
              </label>
              <input
                {...register("title", { required: true })}
                autoComplete="on"
                className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="e.g. Math 101 Finals"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                {...register("description", { required: true })}
                autoComplete="on"
                className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                rows="3"
                placeholder="Brief description of the quiz"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Timer (minutes)
                </label>
                <input
                  type="number"
                  {...register("timer", {
                    required: true,
                    min: 1,
                    valueAsNumber: true,
                  })}
                  className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="flex items-center pt-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register("shuffleQuestions")}
                    className="w-5 h-5 text-indigo-600 rounded"
                  />
                  <span className="text-gray-700">Shuffle Questions</span>
                </label>
              </div>
            </div>
          </div>

          {/* Bulk Import Section */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={() => setShowBulkImport(!showBulkImport)}
                className="text-indigo-600 font-medium hover:text-indigo-800 flex items-center gap-2"
              >
                {showBulkImport ? "Hide Import" : "Import Questions from JSON"}
              </button>
            </div>

            {showBulkImport && (
              <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                <p className="text-sm text-gray-500">
                  Paste your JSON array of questions below. Format:
                  <pre className="mt-2 bg-gray-50 p-2 rounded text-xs overflow-x-auto">
                    {`[
  {
    "question": "Question text",
    "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
    "correctAnswer": "Option 2"
  }
]`}
                  </pre>
                </p>
                <textarea
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-sm"
                  rows="10"
                  placeholder="Results in..."
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleBulkImport}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    Parse & Import
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Questions */}
          <div className="space-y-6">
            {fields.map((field, qIndex) => (
              <div
                key={field.id}
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative"
              >
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Question {qIndex + 1}
                </h3>
                <button
                  type="button"
                  onClick={() => remove(qIndex)}
                  className="absolute top-6 right-6 text-red-500 hover:text-red-700"
                >
                  Remove
                </button>

                <div className="mb-4">
                  <input
                    {...register(`questions.${qIndex}.questionText`, {
                      required: true,
                    })}
                    className="w-full p-3 border rounded-xl bg-gray-50 focus:bg-white transition-colors outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Enter question text"
                  />
                </div>

                <div className="space-y-3">
                  {/* We render 4 options statically for simplicity, or we could map them */}
                  {[0, 1, 2, 3].map((oIndex) => (
                    <div key={oIndex} className="flex items-center gap-3">
                      <input
                        type="radio"
                        name={`q${qIndex}_correct`}
                        checked={watch(
                          `questions.${qIndex}.options.${oIndex}.isCorrect`,
                        )}
                        onChange={() => setCorrectOption(qIndex, oIndex)}
                        className="w-5 h-5 text-indigo-600"
                      />
                      <input
                        {...register(
                          `questions.${qIndex}.options.${oIndex}.text`,
                          { required: true },
                        )}
                        className={`flex-1 p-2 border rounded-lg outline-none focus:border-indigo-500 ${watch(`questions.${qIndex}.options.${oIndex}.isCorrect`) ? "border-indigo-500 bg-indigo-50" : ""}`}
                        placeholder={`Option ${oIndex + 1}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addQuestion}
            className="w-full py-4 border-2 border-dashed border-gray-300 rounded-2xl text-gray-500 font-semibold hover:border-indigo-500 hover:text-indigo-600 transition-colors"
          >
            + Add Question
          </button>

          <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 flex justify-end gap-4 shadow-lg z-10">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="px-6 py-2.5 text-gray-600 font-medium hover:bg-gray-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-2.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save Quiz"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuizEditor;
