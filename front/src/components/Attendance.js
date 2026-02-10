import React, { useState, useEffect } from 'react';
import { studentAPI, attendanceAPI } from '../services/api';
import { getCurrentDate, showAlert } from '../utils/helpers';

const Attendance = ({ currentUser }) => {
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [formData, setFormData] = useState({
    date: getCurrentDate(),
    subject: 'Mathematics'
  });
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadStudents();
  }, [currentUser]);

  useEffect(() => {
    if (students.length > 0) {
      initializeAttendanceRecords();
    }
  }, [students, formData.date, formData.subject]);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const response = await studentAPI.getStudentsByClass(currentUser.class);
      setStudents(response.data);
    } catch (error) {
      showAlert('Failed to load students', 'error');
    } finally {
      setLoading(false);
    }
  };

  const initializeAttendanceRecords = async () => {
    try {
      // Load existing attendance for the selected date and subject
      const response = await attendanceAPI.getClassAttendance(
        currentUser.class, 
        formData.date, 
        formData.subject
      );
      
      const existingRecords = response.data;
      
      // Initialize records for all students
      const initialRecords = students.map(student => {
        const existingRecord = existingRecords.find(record => 
          record.studentId._id === student._id
        );
        
        return {
          studentId: student._id,
          studentName: student.name,
          rollNumber: student.rollNumber,
          status: existingRecord ? existingRecord.status : 'present',
          notes: existingRecord ? existingRecord.notes : ''
        };
      });
      
      setAttendanceRecords(initialRecords);
    } catch (error) {
      console.error('Failed to load existing attendance:', error);
      // Initialize with default 'present' status
      const initialRecords = students.map(student => ({
        studentId: student._id,
        studentName: student.name,
        rollNumber: student.rollNumber,
        status: 'present',
        notes: ''
      }));
      setAttendanceRecords(initialRecords);
    }
  };

  const handleFormChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleStatusChange = (studentId, newStatus) => {
    setAttendanceRecords(prev => 
      prev.map(record =>
        record.studentId === studentId
          ? { ...record, status: newStatus }
          : record
      )
    );
  };

  const handleSubmitAttendance = async () => {
    if (attendanceRecords.length === 0) {
      showAlert('No students to mark attendance for', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await attendanceAPI.markAttendance({
        teacherId: currentUser.id,
        date: formData.date,
        class: currentUser.class,
        subject: formData.subject,
        attendanceRecords: attendanceRecords.map(record => ({
          studentId: record.studentId,
          status: record.status,
          notes: record.notes
        }))
      });
      
      showAlert(`Attendance marked successfully for ${attendanceRecords.length} students!`, 'success');
    } catch (error) {
      showAlert(error.response?.data?.message || 'Failed to mark attendance', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusCount = (status) => {
    return attendanceRecords.filter(record => record.status === status).length;
  };

  if (loading) {
    return (
      <div>
        <h2>Mark Attendance</h2>
        <div className="card">
          <p>Loading students...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2>Mark Attendance</h2>
      
      <div className="card">
        <div className="attendance-form">
          <div className="form-row">
            <div className="form-group">
              <label>Date:</label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleFormChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Subject:</label>
              <select
                name="subject"
                value={formData.subject}
                onChange={handleFormChange}
                required
              >
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science</option>
                <option value="English">English</option>
                <option value="History">History</option>
                <option value="Geography">Geography</option>
              </select>
            </div>
            <div className="form-group">
              <label>Class:</label>
              <input
                type="text"
                value={currentUser.class}
                readOnly
                disabled
              />
            </div>
          </div>
        </div>

        {/* Attendance Summary */}
        {attendanceRecords.length > 0 && (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(3, 1fr)', 
            gap: '1rem', 
            marginBottom: '1rem',
            padding: '1rem',
            background: '#f8f9fa',
            borderRadius: '5px'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#4CAF50' }}>
                {getStatusCount('present')}
              </div>
              <div>Present</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f44336' }}>
                {getStatusCount('absent')}
              </div>
              <div>Absent</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#FF9800' }}>
                {getStatusCount('late')}
              </div>
              <div>Late</div>
            </div>
          </div>
        )}

        {/* Student List */}
        <div className="student-list">
          {attendanceRecords.length > 0 ? (
            attendanceRecords.map(record => (
              <div 
                key={record.studentId} 
                className={`student-item ${record.status}`}
              >
                <div><strong>{record.rollNumber}</strong></div>
                <div>{record.studentName}</div>
                <select
                  className="status-select"
                  value={record.status}
                  onChange={(e) => handleStatusChange(record.studentId, e.target.value)}
                >
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="late">Late</option>
                </select>
              </div>
            ))
          ) : (
            <p>No students found in this class.</p>
          )}
        </div>

        {attendanceRecords.length > 0 && (
          <button 
            className="btn btn-primary" 
            onClick={handleSubmitAttendance}
            disabled={submitting}
            style={{ marginTop: '1rem', width: '100%' }}
          >
            {submitting ? 'Submitting...' : 'Submit Attendance'}
          </button>
        )}
      </div>
    </div>
  );
};

export default Attendance;