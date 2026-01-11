import React, { useState } from "react"; 
import api from "../api"; 
import "../styles/AdminLogin.css";
import logo from '../images/talenthub-logo.png';
import { useNavigate } from "react-router-dom";

const AdminRegister = () => {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "student" 
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (formData.password !== formData.confirmPassword) {
      setError("Mật khẩu xác nhận không khớp!");
      return;
    }

    if (formData.password.length < 6) {
      setError("Mật khẩu phải có ít nhất 6 ký tự!");
      return;
    }

    try {
      const res = await api.post("/admin/register", { 
        fullName: formData.fullName,
        email: formData.email,
        username: formData.email, 
        password: formData.password,
        role: formData.role
      }); 
      
      if (res.data.success) {
        setSuccess("Đăng ký thành công! Bạn sẽ được chuyển hướng đến trang đăng nhập.");
        setTimeout(() => {
          navigate("/login"); 
        }, 3000);
      } else {
        setError(res.data.message);
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Đăng ký thất bại. Vui lòng kiểm tra lại thông tin!";
      setError(msg);
      console.error("LỖI ĐĂNG KÝ:", err);
    }
  };

// 🎯 ĐÃ XÓA HÀM handleSocialAuth để giải quyết cảnh báo no-unused-vars

  return (
    <div className="login-container">
      <div className="login-card">
        
        <div className="login-banner">
          <div className="logo-placeholder">
              <img 
                src={logo} 
                alt="TalentHub Logo" 
                className="logo-image"
              />
              <div className="logo-subtext">Kết nối nhân tài</div>
          </div>
          <p className="slogan">Tối ưu tuyển dụng</p>
        </div>

        <div className="login-content">
          <h2 className="welcome-heading">Tạo tài khoản mới</h2>
          <p className="welcome-subtext">Bắt đầu hành trình của bạn ngay hôm nay</p>

          <form className="login-form-new" onSubmit={handleSubmit}>
            {error && <p className="error error-register">{error}</p>}
            {success && <p className="success success-register">{success}</p>}

            <label>Tên đầy đủ</label>
            <input
              type="text"
              name="fullName"
              placeholder="Nhập tên đầy đủ"
              value={formData.fullName}
              onChange={handleChange}
              required
            />
            
            <label>Email</label>
            <input
              type="email"
              name="email"
              placeholder="Nhập email"
              value={formData.email}
              onChange={handleChange}
              required
            />
            
            {/* Chọn vai trò (Role Select) */}
            <label>Chọn vai trò đăng ký</label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              required
              className="role-select"
            >
              <option value="student">Học Sinh/Sinh Viên</option>
              <option value="general_user">Giáo viên</option>
              
            </select>


            <label>Mật khẩu</label>
            <input
              type="password"
              name="password"
              placeholder="Tối thiểu 6 ký tự"
              value={formData.password}
              onChange={handleChange}
              required
            />

            <label>Xác nhận mật khẩu</label>
            <input
              type="password"
              name="confirmPassword"
              placeholder="Nhập lại mật khẩu"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />

            <button type="submit" className="login-button">Đăng ký</button>
          </form>
          
          {/* 🎯 ĐÃ XÓA PHẦN ĐĂNG KÝ BẰNG GOOGLE */}

          <div className="register-link-section">
            <p>Bạn đã có tài khoản? <a href="/login" className="register-link">Đăng nhập ngay</a></p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default AdminRegister;