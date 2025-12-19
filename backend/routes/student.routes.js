const express = require("express");
const router = express.Router();
const Student = require("../models/Student");

// @route   GET /api/students
// @desc    Get all students
router.get("/", async (req, res) => {
    try {
        const students = await Student.find().sort({ rollNo: 1 });
        res.json(students);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// @route   GET /api/students/:rollNo
// @desc    Get single student
router.get("/:rollNo", async (req, res) => {
    try {
        const student = await Student.findOne({ rollNo: req.params.rollNo });
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }
        res.json(student);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// @route   POST /api/students
// @desc    Create new student
router.post("/", async (req, res) => {
    try {
        const student = new Student(req.body);
        await student.save();
        res.status(201).json({ 
            message: "Student added successfully", 
            student 
        });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// @route   PUT /api/students/:rollNo
// @desc    Update student
router.put("/:rollNo", async (req, res) => {
    try {
        const student = await Student.findOneAndUpdate(
            { rollNo: req.params.rollNo },
            req.body,
            { new: true, runValidators: true }
        );
        
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }
        
        res.json({ 
            message: "Student updated successfully", 
            student 
        });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// @route   DELETE /api/students/:rollNo
// @desc    Delete student
router.delete("/:rollNo", async (req, res) => {
    try {
        const student = await Student.findOneAndDelete({ 
            rollNo: req.params.rollNo 
        });
        
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }
        
        res.json({ 
            message: "Student deleted successfully" 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;