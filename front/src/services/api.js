import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authAPI = {
  login: (email, password) => 
    api.post('/login', { email, password }),
  
  registerTeacher: (name, email, password, userClass) => 
    api.post('/register/teacher', { name, email, password, class: userClass }),
  
  registerStudent: (studentData) => 
    api.post('/register/student', studentData),
};

export const studentAPI = {
  addStudent: (studentData) => 
    api.post('/register/student', studentData), // Updated endpoint
  
  getStudentsByTeacher: (teacherId) => 
    api.get(`/students/teacher/${teacherId}`),
  
  getStudentsByClass: (classValue) => 
    api.get(`/students/class/${classValue}`),
  
  deleteStudent: (studentId) => 
    api.delete(`/students/${studentId}`),
};

export const attendanceAPI = {
  markAttendance: (attendanceData) => 
    api.post('/attendance/mark', attendanceData),
  
  getClassAttendance: (classValue, date, subject) => 
    api.get(`/attendance/class/${classValue}/date/${date}?subject=${subject || ''}`),
  
  getStudentAttendance: (studentId, month, year, subject) => 
    api.get(`/attendance/student/${studentId}?month=${month}&year=${year}&subject=${subject || ''}`),
  
  getAttendanceSummary: (studentId, month, year, subject) => 
    api.get(`/attendance/summary/${studentId}?month=${month}&year=${year}&subject=${subject || ''}`),
  
  // New endpoint for student summary with subject breakdown
  getStudentSummary: (studentId, month, year, subject) => 
    api.get(`/attendance/summary/student/${studentId}?month=${month}&year=${year}&subject=${subject || ''}`),
};

export const initAPI = {
  initializeData: () => 
    api.post('/init'),
};

// Add error handling interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with error status
      console.error('API Error:', error.response.data);
    } else if (error.request) {
      // Request made but no response received
      console.error('Network Error:', error.request);
    } else {
      // Something else happened
      console.error('Error:', error.message);
    }
    return Promise.reject(error);
  }
);

export default api;