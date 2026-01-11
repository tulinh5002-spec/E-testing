import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './styles/Onboarding.css'; // File CSS sẽ tạo ở bước 3

// Import Icon (Bạn có thể thay bằng thẻ <img> trỏ đến ảnh thật của bạn)
import { FaUserGraduate, FaChalkboardTeacher, FaBuilding } from 'react-icons/fa';
import { updateProfile } from '../api'; // Hàm API cập nhật thông tin (tự tạo)
import { toast, ToastContainer } from 'react-toastify';

const Onboarding = () => {
  const navigate = useNavigate();
  
  // State lưu vai trò đang chọn
  const [role, setRole] = useState('student'); // Mặc định là học sinh

  // State lưu dữ liệu form
  const [formData, setFormData] = useState({
    fullName: '',
    gender: 'Nam',
    dateOfBirth: '',
    schoolName: '',      // Cho học sinh
    educationLevel: '',  // Cho học sinh
    workplace: '',       // Cho giáo viên/doanh nghiệp
  });

  // Xử lý khi nhập liệu
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Xử lý khi bấm nút Xác nhận
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // 1. Kiểm tra dữ liệu trống (Validation cơ bản)
    if (!formData.fullName || !formData.dateOfBirth) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc!");
      return;
    }

    try {
      // 2. Gọi API cập nhật (Bạn cần viết hàm này bên api.js)
      // Gửi kèm cả role và formData
      const res = await updateProfile({ ...formData, role });
      
      if (res && res.success) {
        toast.success("Cập nhật thành công!");
        // 3. Chuyển hướng vào Dashboard tương ứng
        setTimeout(() => {
            if (role === 'student') navigate('/studentdashboard');
            else if (role === 'admin') navigate('/admin/dashboard');
            else if (role === 'teacher') navigate('/teacher/quiz-list'); // Ví dụ
            else navigate('/'); 
        }, 1000);
      }
    } catch (error) {
      console.error(error);
      toast.error("Có lỗi xảy ra, vui lòng thử lại.");
    }
  };

  return (
    <div className="onboarding-container">
      <ToastContainer />
      <div className="onboarding-card">
        <h2 className="onboarding-title">Chào mừng bạn đến với EduQuiz</h2>

        {/* --- PHẦN 1: CHỌN VAI TRÒ (3 CARDS) --- */}
        <div className="role-selection-grid">
          {/* Card Học sinh */}
          <div 
            className={`role-card ${role === 'student' ? 'active' : ''}`}
            onClick={() => setRole('student')}
          >
            <div className="role-img-placeholder student-img">
                {/* Thay icon này bằng thẻ <img src="..." /> của bạn */}
                <FaUserGraduate size={40} /> 
            </div>
            <div className="radio-container">
                <div className={`custom-radio ${role === 'student' ? 'checked' : ''}`}></div>
                <span>Học sinh, sinh viên</span>
            </div>
          </div>

          {/* Card Giáo viên */}
          <div 
            className={`role-card ${role === 'teacher' ? 'active' : ''}`}
            onClick={() => setRole('teacher')}
          >
            <div className="role-img-placeholder teacher-img">
                <FaChalkboardTeacher size={40} />
            </div>
            <div className="radio-container">
                <div className={`custom-radio ${role === 'teacher' ? 'checked' : ''}`}></div>
                <span>Giáo viên</span>
            </div>
          </div>

          {/* Card Tổ chức */}
          <div 
            className={`role-card ${role === 'company' ? 'active' : ''}`}
            onClick={() => setRole('company')}
          >
            <div className="role-img-placeholder company-img">
                <FaBuilding size={40} />
            </div>
            <div className="radio-container">
                <div className={`custom-radio ${role === 'company' ? 'checked' : ''}`}></div>
                <span>Tổ chức, doanh nghiệp</span>
            </div>
          </div>
        </div>

        {/* --- PHẦN 2: FORM NHẬP LIỆU --- */}
        <form className="onboarding-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Họ và tên <span className="required">*</span></label>
              <input 
                type="text" 
                name="fullName" 
                placeholder="Nhập họ tên của bạn" 
                value={formData.fullName}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>Giới tính <span className="required">*</span></label>
              <select name="gender" value={formData.gender} onChange={handleChange}>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Ngày sinh <span className="required">*</span></label>
              <input 
                type="date" 
                name="dateOfBirth" 
                value={formData.dateOfBirth}
                onChange={handleChange}
              />
            </div>
            
            {/* HIỂN THỊ RIÊNG CHO HỌC SINH */}
            {role === 'student' && (
            <div className="form-group">
              <label>Trình độ học vấn <span className="required">*</span></label>
              <select name="educationLevel" value={formData.educationLevel} onChange={handleChange}>
                <option value="">Chọn Trình độ học vấn</option>
                <option value="Tieuhoc">Tiểu học</option>
                <option value="THCS">Trung học cơ sở</option>
                <option value="THPT">Trung học phổ thông</option>
                <option value="Daihoc">Đại học / Cao đẳng</option>
              </select>
            </div>
            )}
          </div>

          {/* HIỂN THỊ RIÊNG CHO HỌC SINH */}
          {role === 'student' && (
            <div className="form-group full-width">
              <label>Trường học <span className="required">*</span></label>
              <input 
                type="text"
                name="schoolName"
                placeholder="Nhập tên trường học"
                value={formData.schoolName}
                onChange={handleChange}
              />
            </div>
          )}

          {/* HIỂN THỊ RIÊNG CHO GIÁO VIÊN / DOANH NGHIỆP */}
          {(role === 'teacher' || role === 'company') && (
            <div className="form-group full-width">
              <label>Nơi công tác, làm việc <span className="required">*</span></label>
              <input 
                type="text"
                name="workplace"
                placeholder="Nhập nơi công tác, làm việc của bạn"
                value={formData.workplace}
                onChange={handleChange}
              />
            </div>
          )}

          <button type="submit" className="submit-btn">Xác nhận</button>
        </form>

      </div>
    </div>
  );
};

export default Onboarding;