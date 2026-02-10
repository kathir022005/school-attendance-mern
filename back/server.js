const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');  

dotenv.config();                   

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));


// User Schema
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['student', 'teacher'],
    default: 'student'
  },
  class: {
    type: String,
    required: true
  },
  rollNumber: {
    type: String
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Attendance Schema
const attendanceSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  class: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['present', 'absent', 'late'],
    default: 'present'
  },
  subject: {
    type: String,
    required: true
  },
  notes: {
    type: String
  }
});

// Models
const User = mongoose.model('User', userSchema);
const Attendance = mongoose.model('Attendance', attendanceSchema);

// Routes

// Login route for both teachers and students
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }
    
    if (user.password !== password) {
      return res.status(400).json({ message: 'Invalid password' });
    }
    
    res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        class: user.class,
        rollNumber: user.rollNumber
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Register teacher
app.post('/api/register/teacher', async (req, res) => {
  try {
    const { name, email, password, class: userClass } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }
    
    const teacher = new User({
      name,
      email,
      password,
      role: 'teacher',
      class: userClass
    });
    
    await teacher.save();
    
    res.json({
      message: 'Teacher registered successfully',
      teacher: {
        id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        role: teacher.role,
        class: teacher.class
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Register student (by teacher)
app.post('/api/register/student', async (req, res) => {
  try {
    const { name, email, password, class: userClass, rollNumber, teacherId } = req.body;
    
    // Verify teacher exists
    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(400).json({ message: 'Invalid teacher' });
    }
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Student already exists' });
    }
    
    const student = new User({
      name,
      email,
      password,
      role: 'student',
      class: userClass,
      rollNumber,
      teacherId
    });
    
    await student.save();
    
    res.json({
      message: 'Student registered successfully',
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        class: student.class,
        rollNumber: student.rollNumber
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get students by teacher
app.get('/api/students/teacher/:teacherId', async (req, res) => {
  try {
    const students = await User.find({ 
      role: 'student', 
      teacherId: req.params.teacherId 
    }).sort({ rollNumber: 1 });
    
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get student's own attendance
app.get('/api/attendance/student/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;
    const { month, year, subject } = req.query;
    
    let query = { studentId };
    
    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      query.date = { $gte: startDate, $lte: endDate };
    }
    
    if (subject) {
      query.subject = subject;
    }
    
    const attendance = await Attendance.find(query)
      .populate('teacherId', 'name')
      .sort({ date: -1 });
    
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get student's attendance summary
app.get('/api/attendance/summary/student/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;
    const { month, year, subject } = req.query;
    
    let query = { studentId };
    
    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      query.date = { $gte: startDate, $lte: endDate };
    }
    
    if (subject) {
      query.subject = subject;
    }
    
    const attendance = await Attendance.find(query);
    
    const summary = {
      total: attendance.length,
      present: attendance.filter(a => a.status === 'present').length,
      absent: attendance.filter(a => a.status === 'absent').length,
      late: attendance.filter(a => a.status === 'late').length,
      percentage: 0,
      attendanceBySubject: {}
    };
    
    // Calculate percentage
    if (summary.total > 0) {
      summary.percentage = ((summary.present / summary.total) * 100).toFixed(2);
    }
    
    // Calculate by subject
    attendance.forEach(record => {
      if (!summary.attendanceBySubject[record.subject]) {
        summary.attendanceBySubject[record.subject] = {
          present: 0,
          absent: 0,
          late: 0,
          total: 0
        };
      }
      
      summary.attendanceBySubject[record.subject].total++;
      summary.attendanceBySubject[record.subject][record.status]++;
    });
    
    res.json(summary);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Teacher routes for managing attendance
app.get('/api/students/class/:class', async (req, res) => {
  try {
    const students = await User.find({ 
      role: 'student', 
      class: req.params.class 
    }).sort({ rollNumber: 1 });
    
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.post('/api/attendance/mark', async (req, res) => {
  try {
    const { teacherId, date, class: classValue, subject, attendanceRecords } = req.body;
    
    // Verify teacher exists
    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(400).json({ message: 'Invalid teacher' });
    }
    
    // Delete existing attendance for this date, class and subject
    await Attendance.deleteMany({ 
      date: new Date(date), 
      class: classValue,
      subject: subject
    });
    
    // Create new attendance records
    const attendancePromises = attendanceRecords.map(record => {
      const attendance = new Attendance({
        studentId: record.studentId,
        teacherId: teacherId,
        date: new Date(date),
        class: classValue,
        subject: subject,
        status: record.status,
        notes: record.notes || ''
      });
      return attendance.save();
    });
    
    await Promise.all(attendancePromises);
    
    res.json({ 
      message: 'Attendance marked successfully',
      records: attendanceRecords.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.get('/api/attendance/class/:class/date/:date', async (req, res) => {
  try {
    const { class: classValue, date } = req.params;
    const { subject } = req.query;
    
    let query = { 
      class: classValue,
      date: new Date(date)
    };
    
    if (subject) {
      query.subject = subject;
    }
    
    const attendance = await Attendance.find(query)
      .populate('studentId', 'name rollNumber')
      .populate('teacherId', 'name');
    
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete student
app.delete('/api/students/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;
    
    // Delete student and their attendance records
    await User.findByIdAndDelete(studentId);
    await Attendance.deleteMany({ studentId });
    
    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Initialize with sample data
app.post('/api/init', async (req, res) => {
  try {
    // Clear existing data
    await User.deleteMany({});
    await Attendance.deleteMany({});
    
    // Create sample teacher
    const teacher = new User({
      name: 'John Teacher',
      email: 'teacher@school.com',
      password: 'teacher123',
      role: 'teacher',
      class: '10A'
    });
    await teacher.save();
    
    // Create sample students
    const students = [
      { name: 'Alice Student', email: 'alice@school.com', password: 'student123', class: '10A', rollNumber: '101', teacherId: teacher._id },
      { name: 'Bob Student', email: 'bob@school.com', password: 'student123', class: '10A', rollNumber: '102', teacherId: teacher._id },
      { name: 'Charlie Student', email: 'charlie@school.com', password: 'student123', class: '10A', rollNumber: '103', teacherId: teacher._id }
    ];
    
    const savedStudents = await User.insertMany(students);
    
    res.json({ 
      message: 'Sample data initialized',
      teacher: {
        id: teacher._id,
        name: teacher.name,
        email: teacher.email
      },
      students: savedStudents
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Initialize data: POST http://localhost:${PORT}/api/init`);

});