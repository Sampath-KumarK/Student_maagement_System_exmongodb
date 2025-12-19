const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: [true, "Name is required"],
        trim: true
    },
    rollNo: { 
        type: Number, 
        required: [true, "Roll number is required"],
        unique: true
    },
    password: { 
        type: String, 
        required: [true, "Password is required"],
        minlength: [6, "Password must be at least 6 characters"]
    },
    maths: { 
        type: Number, 
        required: true,
        min: [0, "Marks cannot be less than 0"],
        max: [100, "Marks cannot exceed 100"]
    },
    physics: { 
        type: Number, 
        required: true,
        min: [0, "Marks cannot be less than 0"],
        max: [100, "Marks cannot exceed 100"]
    },
    chemistry: { 
        type: Number, 
        required: true,
        min: [0, "Marks cannot be less than 0"],
        max: [100, "Marks cannot exceed 100"]
    }
}, { 
    timestamps: true 
});

// Calculate total marks virtual
studentSchema.virtual('totalMarks').get(function() {
    return this.maths + this.physics + this.chemistry;
});

// Calculate percentage virtual
studentSchema.virtual('percentage').get(function() {
    return ((this.totalMarks / 300) * 100).toFixed(2);
});

// Calculate grade virtual
studentSchema.virtual('grade').get(function() {
    const perc = this.percentage;
    if (perc >= 90) return 'A';
    if (perc >= 80) return 'B';
    if (perc >= 70) return 'C';
    if (perc >= 60) return 'D';
    return 'F';
});

module.exports = mongoose.model("Student", studentSchema);