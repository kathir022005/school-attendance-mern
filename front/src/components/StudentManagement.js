import React, { useState, useEffect } from 'react';
import { studentAPI } from '../services/api';
import { showAlert, validateEmail } from '../utils/helpers';

const StudentManagement = ({ currentUser }) => {
  const [students, setStudents] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    rollNumber: ''
  });

  useEffect(() => {
    loadStudents();
  }, [currentUser]);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const response = await studentAPI.getStudentsByTeacher(currentUser.id);
      setStudents(response.data);
    } catch (error) {
      showAlert('Failed to load students', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.password || !formData.rollNumber) {
      showAlert('Please fill in all fields', 'error');
      return;
    }

    if (!validateEmail(formData.email)) {
      showAlert('Please enter a valid email', 'error');
      return;
    }

    try {
      await studentAPI.addStudent({
        ...formData,
        class: currentUser.class,
        teacherId: currentUser.id
      });
      
      showAlert('Student added successfully!', 'success');
      setShowAddModal(false);
      setFormData({ name: '', email: '', password: '', rollNumber: '' });
      loadStudents();
    } catch (error) {
      showAlert(error.response?.data?.message || 'Failed to add student', 'error');
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      try {
        await studentAPI.deleteStudent(studentId);
        showAlert('Student deleted successfully!', 'success');
        loadStudents();
      } catch (error) {
        showAlert('Failed to delete student', 'error');
      }
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>Manage Students</h2>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          Add Student
        </button>
      </div>

      {loading ? (
        <div className="card">
          <p>Loading students...</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Class</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.length > 0 ? (
                  students.map(student => (
                    <tr key={student._id}>
                      <td>{student.rollNumber}</td>
                      <td>{student.name}</td>
                      <td>{student.email}</td>
                      <td>{student.class}</td>
                      <td>
                        <button 
                          className="btn btn-danger" 
                          onClick={() => handleDeleteStudent(student._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center' }}>
                      No students found. Add your first student!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Add New Student</h3>
            <form onSubmit={handleAddStudent}>
              <div className="form-group">
                <label>Full Name:</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter student name"
                  required
                />
              </div>
              <div className="form-group">
                <label>Email:</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter student email"
                  required
                />
              </div>
              <div className="form-group">
                <label>Password:</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Create password"
                  required
                />
              </div>
              <div className="form-group">
                <label>Roll Number:</label>
                <input
                  type="text"
                  name="rollNumber"
                  value={formData.rollNumber}
                  onChange={handleInputChange}
                  placeholder="Enter roll number"
                  required
                />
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
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="submit" className="btn btn-primary">
                  Add Student
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentManagement;