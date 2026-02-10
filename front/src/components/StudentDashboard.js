import React, { useState, useEffect } from 'react';
import { attendanceAPI } from '../services/api';
import { getCurrentMonth, showAlert } from '../utils/helpers';

const StudentDashboard = ({ currentUser }) => {
  const [attendance, setAttendance] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState({
    month: getCurrentMonth(),
    subject: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStudentData();
  }, [currentUser, filters]);

  const loadStudentData = async () => {
    try {
      setLoading(true);
      const [year, month] = filters.month.split('-');
      
      // Load attendance records
      const attendanceResponse = await attendanceAPI.getStudentAttendance(
        currentUser.id,
        parseInt(month),
        parseInt(year),
        filters.subject
      );
      setAttendance(attendanceResponse.data);

      // Load summary
      const summaryResponse = await attendanceAPI.getStudentSummary(
        currentUser.id,
        parseInt(month),
        parseInt(year),
        filters.subject
      );
      setSummary(summaryResponse.data);

    } catch (error) {
      showAlert('Failed to load attendance data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      present: { color: '#4CAF50', bgColor: '#e8f5e8' },
      absent: { color: '#f44336', bgColor: '#ffebee' },
      late: { color: '#FF9800', bgColor: '#fff3e0' }
    };
    
    const config = statusConfig[status] || statusConfig.present;
    
    return (
      <span style={{
        padding: '0.25rem 0.75rem',
        borderRadius: '15px',
        fontSize: '0.8rem',
        fontWeight: 'bold',
        backgroundColor: config.bgColor,
        color: config.color,
        textTransform: 'capitalize'
      }}>
        {status}
      </span>
    );
  };

  if (loading) {
    return (
      <div>
        <h2>My Attendance</h2>
        <div className="card">
          <p>Loading your attendance data...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2>👨‍🎓 My Attendance Dashboard</h2>
      
      {/* Student Info Card */}
      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
          <div>
            <strong>Name:</strong> {currentUser.name}
          </div>
          <div>
            <strong>Roll No:</strong> {currentUser.rollNumber}
          </div>
          <div>
            <strong>Class:</strong> {currentUser.class}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <h3>View Attendance</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Select Month:</label>
            <input
              type="month"
              name="month"
              value={filters.month}
              onChange={handleFilterChange}
            />
          </div>
          <div className="form-group">
            <label>Select Subject:</label>
            <select
              name="subject"
              value={filters.subject}
              onChange={handleFilterChange}
            >
              <option value="">All Subjects</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Science">Science</option>
              <option value="English">English</option>
              <option value="History">History</option>
              <option value="Geography">Geography</option>
            </select>
          </div>
        </div>
      </div>

      {/* Overall Summary */}
      {summary && (
        <div className="card">
          <h3>Overall Summary</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-number">{summary.percentage}%</div>
              <div>Overall Attendance</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{summary.present}</div>
              <div>Present Days</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{summary.absent}</div>
              <div>Absent Days</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{summary.late}</div>
              <div>Late Days</div>
            </div>
          </div>

          {/* Subject-wise Breakdown */}
          {Object.keys(summary.attendanceBySubject).length > 0 && (
            <div style={{ marginTop: '2rem' }}>
              <h4>Subject-wise Breakdown</h4>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Late</th>
                      <th>Total</th>
                      <th>Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(summary.attendanceBySubject).map(([subject, data]) => {
                      const percentage = data.total > 0 ? ((data.present / data.total) * 100).toFixed(2) : 0;
                      return (
                        <tr key={subject}>
                          <td>{subject}</td>
                          <td style={{ color: '#4CAF50', fontWeight: 'bold' }}>{data.present}</td>
                          <td style={{ color: '#f44336', fontWeight: 'bold' }}>{data.absent}</td>
                          <td style={{ color: '#FF9800', fontWeight: 'bold' }}>{data.late}</td>
                          <td style={{ fontWeight: 'bold' }}>{data.total}</td>
                          <td style={{ fontWeight: 'bold' }}>
                            <span style={{ 
                              color: percentage >= 75 ? '#4CAF50' : 
                                     percentage >= 50 ? '#FF9800' : '#f44336'
                            }}>
                              {percentage}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Detailed Attendance Records */}
      <div className="card">
        <h3>Detailed Records</h3>
        {attendance.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Marked By</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {attendance.map(record => (
                  <tr key={record._id}>
                    <td>{new Date(record.date).toLocaleDateString()}</td>
                    <td>{record.subject}</td>
                    <td>{getStatusBadge(record.status)}</td>
                    <td>{record.teacherId?.name || 'Teacher'}</td>
                    <td>{record.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No attendance records found for the selected period.</p>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;