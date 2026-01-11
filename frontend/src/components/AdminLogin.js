import React, { useState } from "react";
import api from "../api";
import "../styles/AdminLogin.css";
import { useNavigate } from "react-router-dom";
import logo from '../images/talenthub-logo.png';


const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Mặc định là 'student'
  const [role, setRole] = useState("student"); 
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); 
    
    try {
      // GỬI CẢ ROLE LÊN BACKEND
      const res = await api.post("/admin/login", { email, password, role }); 
      
      if (res.data.success) {
        // ⭐️ FIX: LƯU THÔNG TIN NGƯỜI DÙNG (BAO GỒM full_name) VÀO LOCAL STORAGE
        if(res.data.user) {
            localStorage.setItem('user', JSON.stringify(res.data.user)); 
        }
        
        // CHUYỂN HƯỚNG SỬ DỤNG ĐƯỜNG DẪN TRẢ VỀ TỪ BACKEND
        navigate(res.data.redirect);
      } else {
        setError(res.data.message);
      }
    } catch (err) {
      setError("Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin hoặc trạng thái Server!");
      console.error("LỖI ĐĂNG NHẬP TRUYỀN THỐNG:", err);
    }
  };

  const handleSocialAuth = (provider) => {
    setError("");
    // Lấy Base URL của Backend từ cấu hình của Axios, loại bỏ /api nếu có
    const baseUrl = api.defaults.baseURL ? api.defaults.baseURL.replace('/api', '') : 'http://localhost:8081';
    let authUrl = '';

    if (provider === 'Google') {
        // Gọi đến route đăng nhập Google trên Backend
        authUrl = `${baseUrl}/api/admin/auth/google`; 
    } 

    if (authUrl) {
        window.location.href = authUrl;
    }
  };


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
          <h2 className="welcome-heading">Chào mừng bạn đã trở lại</h2>
          <p className="welcome-subtext">Nơi tài năng gặp gỡ cơ hội</p>

          <form className="login-form-new" onSubmit={handleSubmit}>
            {error && <p className="error">{error}</p>}

            <label>Email</label>
            <input
              type="email"
              placeholder="Nhập email của bạn"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Mật khẩu</label>
            <input
              type="password"
              placeholder="Nhập mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            
            {/* 🎯 Chọn vai trò (Role Select) - Đã đồng bộ với Backend */}
            <label>Chọn vai trò</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
              className="role-select"
            >
              <option value="">Chọn vai trò</option>
              <option value="student">Học Sinh/Sinh Viên</option> 
              <option value="general_user">Giáo viên</option> 
            </select>

            <button type="submit" className="login-button">Đăng nhập</button>
          </form>

          <div className="social-login-section">
            <p className="or-text">HOẶC đăng nhập bằng</p>
            <div className="social-buttons">
              <button 
                type="button" 
                className="social-btn google"
                onClick={() => handleSocialAuth('Google')} 
              >
                <img 
                  src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/google/google-original.svg" 
                  alt="Google" 
                  className="social-icon" 
                />
              </button>
            </div>
          </div>

          <div className="register-link-section">
            <p>Bạn chưa có tài khoản? <a href="/register" className="register-link">Đăng ký ngay</a></p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default AdminLogin;