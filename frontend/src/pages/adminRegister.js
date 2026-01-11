import React, { useState } from "react";
import { register } from '../api';
import "../pages/styles/AdminLogin.css";
import logo from '../assets/image/E.png';
import { useNavigate, Link } from 'react-router-dom';

// 1. Import Toastify
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const AdminRegister = () => {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "user" // Mặc định là user, sau khi đăng nhập sẽ cập nhật role cụ thể sau
  });
  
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

    // Validation
    if (formData.password !== formData.confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp!");
      return;
    }

    if (formData.password.length < 6) {
      toast.warn("Mật khẩu phải có ít nhất 6 ký tự!");
      return;
    }

    try {
      // 2. SỬA LỖI GỌI API: Truyền đúng tham số rời rạc, không truyền đường dẫn
      // Sai: register("/admin/register", object)
      // Đúng: register(fullName, email, password, role)
      const res = await register(
          formData.fullName, 
          formData.email, 
          formData.password, 
          formData.role
      );
      
      // Kiểm tra kết quả (Tùy vào backend trả về success: true hay chỉ trả về data)
      if (res && (res.success || res.data?.success)) {
        toast.success("Đăng ký thành công! Đang chuyển hướng...");
        setTimeout(() => {
          navigate("/login");
        }, 2000);
      } else {
        // Nếu server trả về lỗi logic
        toast.error(res.data?.message || "Đăng ký thất bại!");
      }

    } catch (err) {
      console.error(err);
      // 3. Bắt lỗi kết nối
      const errorMsg = err.response?.data?.message || "Lỗi kết nối đến Server (Backend)!";
      toast.error(errorMsg);
    }
  };

  return (
    <div className="login-container">
      {/* 4. THÊM CONTAINER ĐỂ HIỆN THÔNG BÁO NỔI */}
      <ToastContainer position="top-right" autoClose={3000} />

      <div className="login-card">
        
        {/* Phần Banner - Cột bên trái */}
        <div className="login-banner">
          <div className="logo-placeholder">
                <img 
                 src={logo} 
                 alt="TalentHub Logo" 
                 className="logo-image"
                 />
              <div className="logo-subtext">Kết nối nhân tài</div>
          </div>
          <p className="slogan">Bắt đầu hành trình mới</p>
        </div>

        {/* Phần Form Đăng ký - Cột bên phải */}
        <div className="login-content compact-mode">
          <h2 className="welcome-heading">Tạo tài khoản mới</h2>
          <p className="welcome-subtext">Tham gia cộng đồng nhân tài ngay hôm nay</p>

          {/* Container cho form có thể cuộn */}
          <div className="form-container">
            <form className="login-form-new" onSubmit={handleSubmit}>
              
              {/* 5. ĐÃ XÓA DÒNG ERROR/SUCCESS CŨ ĐỂ GIAO DIỆN KHÔNG BỊ NHẢY */}
              
              <label>Họ và tên</label>
              <input
                type="text"
                name="fullName"
                placeholder="Nhập họ và tên của bạn"
                value={formData.fullName}
                onChange={handleChange}
                required
              />

              <label>Email</label>
              <input
                type="email"
                name="email"
                placeholder="Nhập email của bạn"
                value={formData.email}
                onChange={handleChange}
                required
              />

              <label>Mật khẩu</label>
              <input
                type="password"
                name="password"
                placeholder="Nhập mật khẩu (ít nhất 6 ký tự)"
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
              
              {/* Phần chọn Role tạm thời ẩn hoặc để mặc định là user */}
              
              <button type="submit" className="login-button">Đăng ký</button>
            </form>

            {/* Phần Đăng ký bằng mạng xã hội */}
            <div className="social-login-section">
              <p className="or-text">HOẶC đăng ký bằng</p>
              <div className="social-buttons">
                <button type="button" className="social-btn google">
                  <img 
                    src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/google/google-original.svg" 
                    alt="Google" 
                    className="social-icon" 
                  />
                </button>
                <button type="button" className="social-btn facebook">
                  <img 
                    src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/facebook/facebook-original.svg" 
                    alt="facebook" 
                    className="social-icon" 
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Phần Link Đăng nhập */}
          <div className="register-link-section">
            <p>Bạn đã có tài khoản? <Link to="/login" className="register-link">Đăng nhập ngay</Link></p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default AdminRegister;