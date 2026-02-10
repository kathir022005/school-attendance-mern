import React, { useState, useEffect } from 'react';
import { studentAPI, attendanceAPI } from '../services/api';
import { getCurrentDate, calculatePercentage } from '../utils/helpers';

const Dashboard = ({ currentUser }) => {
  const [stats, setStats] = useState({
    totalStudents: 0,
    presentToday: 0,
    attendanceRate: 0
  });
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [currentUser]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load students count
      const studentsResponse = await studentAPI.getStudentsByTeacher(currentUser.id);
      const students = studentsResponse.data;
      
      // Load today's attendance
      const today = getCurrentDate();
      const attendanceResponse = await attendanceAPI.getClassAttendance(currentUser.class, today);
      const todayAttendance = attendanceResponse.data;
      
      const presentCount = todayAttendance.filter(a => a.status === 'present').length;
      const attendanceRate = students.length > 0 ? calculatePercentage(presentCount, students.length) : 0;

      setStats({
        totalStudents: students.length,
        presentToday: presentCount,
        attendanceRate: attendanceRate
      });

      // Load recent attendance (last 5 records)
      if (students.length > 0) {
        const studentIds = students.map(s => s._id);
        const recentData = todayAttendance.slice(0, 5);
        setRecentAttendance(recentData);
      }

    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="content">
        <h2>Dashboard Overview</h2>
        <div className="card">
          <p>Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2>Dashboard Overview</h2>
      
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-number">{stats.totalStudents}</div>
          <div>Total Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{stats.presentToday}</div>
          <div>Present Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{stats.attendanceRate}%</div>
          <div>Attendance Rate</div>
        </div>
      </div>

      <div className="card">
        <h3>Today's Attendance Summary</h3>
        {recentAttendance.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Roll No</th>
                  <th>Status</th>
                  <th>Subject</th>
                </tr>
              </thead>
              <tbody>
                {recentAttendance.map(record => (
                  <tr key={record._id}>
                    <td>{record.studentId?.name || 'N/A'}</td>
                    <td>{record.studentId?.rollNumber || 'N/A'}</td>
                    <td>
                      <span className={`status-badge ${record.status}`}>
                        {record.status}
                      </span>
                    </td>
                    <td>{record.subject}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No attendance records for today yet.</p>
        )}
      </div>

      <style jsx>{`
        .status-badge {
          padding: 0.25rem 0.5rem;
          border-radius: 15px;
          font-size: 0.8rem;
          font-weight: bold;
          text-transform: capitalize;
        }
        .status-badge.present {
          background: #e8f5e8;
          color: #2e7d32;
        }
        .status-badge.absent {
          background: #ffebee;
          color: #c62828;
        }
        .status-badge.late {
          background: #fff3e0;
          color: #ef6c00;
        }
      `}</style>
    </div>
  );
};

export default Dashboard;