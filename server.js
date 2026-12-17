
const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ===============================
// STUDENT SCHEMA
// ===============================
const Student = mongoose.model(
  "Student",
  new mongoose.Schema({
    name: { type: String, required: true },
    rollNumber: {
      type: String,
      required: true,
      unique: true
    }
  })
);

// ===============================
// EXAM SCHEMA
// ===============================
const Exam = mongoose.model(
  "Exam",
  new mongoose.Schema({
    examName: { type: String, required: true },
    examDate: { type: String, required: true }
  })
);

// ===============================
// SEATING SCHEMA
// ===============================
const Seating = mongoose.model(
  "Seating",
  new mongoose.Schema({
    examId: mongoose.Schema.Types.ObjectId,
    examName: String,
    examDate: String,
    assignments: [
      {
        studentName: String,
        rollNumber: String,
        room: String,
        seatNumber: String
      }
    ]
  })
);

// ===============================
// ADD STUDENT
// ===============================
app.post("/add-student", async (req, res) => {
  try {
    const student = new Student({
      name: req.body.name,
      rollNumber: req.body.rollNumber
    });

    await student.save();
    res.json({ message: "Student added successfully!" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ===============================
// VIEW STUDENTS
// ===============================
app.get("/view-students", async (req, res) => {
  try {
    const students = await Student.find().sort({ rollNumber: 1 });
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ===============================
// ADD EXAM
// ===============================
app.post("/add-exam", async (req, res) => {
  try {
    const exam = new Exam({
      examName: req.body.examName,
      examDate: req.body.examDate
    });

    await exam.save();
    res.json({ message: "Exam added successfully!" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ===============================
// VIEW EXAMS
// ===============================
app.get("/view-exams", async (req, res) => {
  try {
    const exams = await Exam.find().sort({ _id: -1 });
    res.json(exams);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ===============================
// GENERATE SEATING
// 3 ROOMS × 20 SEATS
// ===============================
app.post("/generate-seating", async (req, res) => {
  try {
    const exam = await Exam.findOne().sort({ _id: -1 });

    if (!exam) {
      return res.status(400).json({
        message: "Please add an exam first!"
      });
    }

    const students = await Student.find().sort({
      rollNumber: 1
    });

    if (students.length === 0) {
      return res.status(400).json({
        message: "Please add students first!"
      });
    }

    const rooms = ["Room 101", "Room 102", "Room 103"];
    const seatsPerRoom = 20;
    const totalCapacity = 60;

    if (students.length > totalCapacity) {
      return res.status(400).json({
        message: `Only 60 seats available. ${students.length} students registered.`
      });
    }

    const assignments = students.map((student, index) => {
      const roomIndex = Math.floor(index / seatsPerRoom);
      const seatIndex = index % seatsPerRoom;

      const row = String.fromCharCode(
        65 + Math.floor(seatIndex / 5)
      );

      const column = (seatIndex % 5) + 1;

      return {
        studentName: student.name,
        rollNumber: student.rollNumber,
        room: rooms[roomIndex],
        seatNumber: `${row}${column}`
      };
    });

    const seating = new Seating({
      examId: exam._id,
      examName: exam.examName,
      examDate: exam.examDate,
      assignments
    });

    await seating.save();

    res.json({
      message: "Seating generated successfully!",
      seating
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

// ===============================
// VIEW SEATING
// ===============================
app.get("/view-seating", async (req, res) => {
  try {
    const seating = await Seating.findOne().sort({ _id: -1 });
    res.json(seating || {});
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ===============================
// DASHBOARD STATS
// ===============================
app.get("/dashboard-stats", async (req, res) => {
  try {
    const totalStudents = await Student.countDocuments();
    const totalExams = await Exam.countDocuments();
    const totalSeating = await Seating.countDocuments();

    res.json({
      totalStudents,
      totalExams,
      totalSeating
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ===============================
// START SERVER
// ===============================
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully!");

    app.listen(3000, () => {
      console.log("Server running at http://localhost:3000");
    });
  })
  .catch((error) => {
    console.error("MongoDB Connection Error:", error);
  });