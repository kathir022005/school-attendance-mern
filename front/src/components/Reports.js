import React, { useState, useEffect } from 'react';
import { studentAPI, attendanceAPI } from '../services/api';
import { getCurrentMonth, showAlert } from '../utils/helpers';

const Reports = ({ currentUser }) => {
  const [students, setStudents] = useState([]);
  const [reports, setReports] = useState([]);
  const [filters, setFilters] = useState({
    month: getCurrentMonth(),
    subject: ''
  });
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    loadStudents();
  }, [currentUser]);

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

  const generateReports = async () => {
    if (!filters.month) {
      showAlert('Please select a month', 'error');
      return;
    }

    setGenerating(true);
    try {
      const [year, month] = filters.month.split('-');
      const reportData = [];

      for (const student of students) {
        const response = await attendanceAPI.getAttendanceSummary(
          student._id, 
          parseInt(month), 
          parseInt(year),
          filters.subject
        );
        
        reportData.push({
          studentId: student._id,
          studentName: student.name,
          rollNumber: student.rollNumber,
          ...response.data
        });
      }

      setReports(reportData);
    } catch (error) {
      showAlert('Failed to generate reports', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    });
  };

  const getOverallStats = () => {
    if (reports.length === 0) return null;

    const totalPresent = reports.reduce((sum, report) => sum + report.present, 0);
    const totalAbsent = reports.reduce((sum, report) => sum + report.absent, 0);
    const totalLate = reports.reduce((sum, report) => sum + report.late, 0);
    const totalDays = reports.reduce((sum, report) => sum + report.total, 0);
    const overallPercentage = totalDays > 0 ? ((totalPresent / totalDays) * 100).toFixed(2) : 0;

    return {
      totalPresent,
      totalAbsent,
      totalLate,
      totalDays,
      overallPercentage
    };
  };

  // Export to CSV function
  const exportToCSV = () => {
    if (reports.length === 0) {
      showAlert('No data to export', 'error');
      return;
    }

    const overallStats = getOverallStats();
    const monthName = new Date(filters.month + '-01').toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long' 
    });
    
    // Create CSV headers
    const headers = ['Roll No', 'Student Name', 'Present', 'Absent', 'Late', 'Total Days', 'Percentage'];
    
    // Create CSV rows
    const rows = reports.map(report => [
      report.rollNumber,
      report.studentName,
      report.present,
      report.absent,
      report.late,
      report.total,
      report.percentage + '%'
    ]);

    // Add overall summary
    const summaryRow = ['OVERALL SUMMARY', '', overallStats.totalPresent, overallStats.totalAbsent, 
                      overallStats.totalLate, overallStats.totalDays, overallStats.overallPercentage + '%'];

    // Combine all data
    const csvContent = [
      ['Attendance Report - ' + monthName + (filters.subject ? ' - ' + filters.subject : '')],
      [],
      headers,
      ...rows,
      [],
      summaryRow
    ].map(row => row.join(',')).join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `attendance_report_${filters.month}${filters.subject ? '_' + filters.subject : ''}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showAlert('CSV file downloaded successfully!', 'success');
  };

  // Export to PDF function
  const exportToPDF = () => {
    if (reports.length === 0) {
      showAlert('No data to export', 'error');
      return;
    }

    const overallStats = getOverallStats();
    const monthName = new Date(filters.month + '-01').toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long' 
    });

    // Create a new window for PDF content
    const printWindow = window.open('', '_blank');
    const title = `Attendance Report - ${monthName}${filters.subject ? ' - ' + filters.subject : ''}`;
    
    const pdfContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${title}</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 20px; 
            color: #333;
          }
          .header { 
            text-align: center; 
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 10px;
          }
          .summary { 
            background: #f5f5f5; 
            padding: 15px; 
            margin-bottom: 20px;
            border-radius: 5px;
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 15px;
            margin-bottom: 20px;
          }
          .summary-item {
            text-align: center;
            padding: 10px;
            background: white;
            border-radius: 5px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          .summary-number {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-bottom: 20px;
          }
          th, td { 
            border: 1px solid #ddd; 
            padding: 12px; 
            text-align: left; 
          }
          th { 
            background-color: #f8f9fa; 
            font-weight: bold;
          }
          .good { color: #28a745; }
          .average { color: #ffc107; }
          .poor { color: #dc3545; }
          .footer { 
            text-align: center; 
            margin-top: 30px;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${title}</h1>
          <p>Class: ${currentUser.class} | Generated on: ${new Date().toLocaleDateString()}</p>
        </div>

        <div class="summary">
          <h2>Overall Summary</h2>
          <div class="summary-grid">
            <div class="summary-item">
              <div class="summary-number">${overallStats.overallPercentage}%</div>
              <div>Overall Attendance</div>
            </div>
            <div class="summary-item">
              <div class="summary-number">${overallStats.totalPresent}</div>
              <div>Total Present</div>
            </div>
            <div class="summary-item">
              <div class="summary-number">${overallStats.totalAbsent}</div>
              <div>Total Absent</div>
            </div>
            <div class="summary-item">
              <div class="summary-number">${overallStats.totalLate}</div>
              <div>Total Late</div>
            </div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Roll No</th>
              <th>Student Name</th>
              <th>Present</th>
              <th>Absent</th>
              <th>Late</th>
              <th>Total Days</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody>
            ${reports.map(report => `
              <tr>
                <td>${report.rollNumber}</td>
                <td>${report.studentName}</td>
                <td>${report.present}</td>
                <td>${report.absent}</td>
                <td>${report.late}</td>
                <td>${report.total}</td>
                <td class="${
                  report.percentage >= 75 ? 'good' : 
                  report.percentage >= 50 ? 'average' : 'poor'
                }">
                  ${report.percentage}%
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          <p>Generated by School Attendance System</p>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(pdfContent);
    printWindow.document.close();
    
    // Wait for content to load then print
    setTimeout(() => {
      printWindow.print();
      showAlert('PDF is ready for printing/saving!', 'success');
    }, 500);
  };

  const overallStats = getOverallStats();

  return (
    <div>
      <h2>Attendance Reports</h2>
      
      <div className="card">
        <div className="form-row">
          <div className="form-group">
            <label>Select Month:</label>
            <input
              type="month"
              name="month"
              value={filters.month}
              onChange={handleFilterChange}
              required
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
          <div className="form-group">
            <button 
              className="btn btn-primary" 
              onClick={generateReports}
              disabled={generating || students.length === 0}
              style={{ marginTop: '1.5rem' }}
            >
              {generating ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
        </div>

        {/* Export Buttons */}
        {reports.length > 0 && (
          <div style={{ 
            display: 'flex', 
            gap: '1rem', 
            marginBottom: '1rem',
            padding: '1rem',
            background: '#f8f9fa',
            borderRadius: '5px'
          }}>
            <button 
              className="btn btn-secondary" 
              onClick={exportToCSV}
              style={{ flex: 1 }}
            >
              📊 Export to CSV
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={exportToPDF}
              style={{ flex: 1 }}
            >
              📄 Export to PDF
            </button>
          </div>
        )}

        {loading ? (
          <p>Loading students...</p>
        ) : students.length === 0 ? (
          <p>No students found. Please add students first.</p>
        ) : reports.length > 0 ? (
          <>
            {/* Overall Statistics */}
            {overallStats && (
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(4, 1fr)', 
                gap: '1rem', 
                marginBottom: '2rem',
                padding: '1rem',
                background: 'linear-gradient(135deg, #667eea, #764ba2)',
                color: 'white',
                borderRadius: '8px'
              }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                    {overallStats.overallPercentage}%
                  </div>
                  <div>Overall Attendance</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                    {overallStats.totalPresent}
                  </div>
                  <div>Total Present</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                    {overallStats.totalAbsent}
                  </div>
                  <div>Total Absent</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                    {overallStats.totalLate}
                  </div>
                  <div>Total Late</div>
                </div>
              </div>
            )}

            {/* Detailed Report Table */}
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student Name</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Late</th>
                    <th>Total</th>
                    <th>Percentage</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map(report => (
                    <tr key={report.studentId}>
                      <td>{report.rollNumber}</td>
                      <td>{report.studentName}</td>
                      <td style={{ color: '#4CAF50', fontWeight: 'bold' }}>{report.present}</td>
                      <td style={{ color: '#f44336', fontWeight: 'bold' }}>{report.absent}</td>
                      <td style={{ color: '#FF9800', fontWeight: 'bold' }}>{report.late}</td>
                      <td style={{ fontWeight: 'bold' }}>{report.total}</td>
                      <td style={{ fontWeight: 'bold' }}>
                        <span style={{ 
                          color: report.percentage >= 75 ? '#4CAF50' : 
                                 report.percentage >= 50 ? '#FF9800' : '#f44336'
                        }}>
                          {report.percentage}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p>Select filters and generate report to view attendance data.</p>
        )}
      </div>
    </div>
  );
};

export default Reports;