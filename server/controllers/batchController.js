const Batch = require("../models/Batch");
const User = require("../models/User");

// Create a new batch
exports.createBatch = async (req, res) => {
  try {
    const { name, description, studentCount } = req.body;
    const teacherId = req.user.id;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Batch name is required",
      });
    }

    const batch = await Batch.create({
      name,
      description: description || "",
      studentCount: studentCount || 0,
      teacher: teacherId,
    });

    // Add batch to teacher's batches array
    await User.findByIdAndUpdate(teacherId, {
      $push: { batches: batch._id },
    });

    return res.status(201).json({
      success: true,
      message: "Batch created successfully",
      data: batch,
    });
  } catch (error) {
    console.error("Error creating batch:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create batch",
      error: error.message,
    });
  }
};

// Get all batches for logged-in teacher
exports.getBatches = async (req, res) => {
  try {
    const teacherId = req.user.id;

    const batches = await Batch.find({ teacher: teacherId }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      data: batches,
    });
  } catch (error) {
    console.error("Error getting batches:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get batches",
      error: error.message,
    });
  }
};

// Get single batch by ID
exports.getBatchById = async (req, res) => {
  try {
    const { id } = req.params;
    const teacherId = req.user.id;

    const batch = await Batch.findById(id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found",
      });
    }

    // Verify teacher owns this batch
    if (batch.teacher.toString() !== teacherId && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to view this batch",
      });
    }

    return res.status(200).json({
      success: true,
      data: batch,
    });
  } catch (error) {
    console.error("Error getting batch:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get batch",
      error: error.message,
    });
  }
};

// Update batch
exports.updateBatch = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, studentCount } = req.body;
    const teacherId = req.user.id;

    const batch = await Batch.findById(id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found",
      });
    }

    // Verify teacher owns this batch
    if (batch.teacher.toString() !== teacherId && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to update this batch",
      });
    }

    // Update fields
    if (name) batch.name = name;
    if (description !== undefined) batch.description = description;
    if (studentCount !== undefined) batch.studentCount = studentCount;

    await batch.save();

    return res.status(200).json({
      success: true,
      message: "Batch updated successfully",
      data: batch,
    });
  } catch (error) {
    console.error("Error updating batch:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update batch",
      error: error.message,
    });
  }
};

// Delete batch
exports.deleteBatch = async (req, res) => {
  try {
    const { id } = req.params;
    const teacherId = req.user.id;

    const batch = await Batch.findById(id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found",
      });
    }

    // Verify teacher owns this batch
    if (batch.teacher.toString() !== teacherId && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to delete this batch",
      });
    }

    await Batch.findByIdAndDelete(id);

    // Remove batch from teacher's batches array
    await User.findByIdAndUpdate(teacherId, {
      $pull: { batches: id },
    });

    return res.status(200).json({
      success: true,
      message: "Batch deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting batch:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete batch",
      error: error.message,
    });
  }
};
