import React, { useState } from "react";
import { login } from '../api';
import "../pages/styles/AdminLogin.css";
import logo from '../assets/image/E.png';
import { useNavigate, Link } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await login(email, password); 
      
      // Kiểm tra kết quả từ Server
      if (res && (res.success || res.data?.success)) { 
        toast.success("Đăng nhập thành công!");
        
        // Lấy dữ liệu từ phản hồi
        const data = res.data || res; // Xử lý tùy theo cấu trúc trả về
        const token = data.token;
        const role = data.role;
        
        // QUAN TRỌNG: Lấy trạng thái đã điền form chưa
        // (Server phải trả về biến này, ví dụ 0 hoặc 1)
        const isCompleted = data.isProfileCompleted; 

        if (token) {
            localStorage.setItem('token', token);
            localStorage.setItem('role', role);
            localStorage.setItem('email', email);
        }

        // LOGIC CHUYỂN HƯỚNG MỚI
        setTimeout(() => {
            // 1. Nếu chưa điền thông tin (isCompleted == 0 hoặc false) -> Sang trang Onboarding
            if (!isCompleted || isCompleted === 0) {
                console.log("Chưa điền thông tin -> Chuyển sang Onboarding");
                navigate("/onboarding");
            } 
            // 2. Nếu đã điền rồi -> Sang Dashboard theo vai trò
            else {
                if (role === 'admin') navigate("/admin/dashboard");
                else if (role === 'student') navigate("/studentdashboard");
                else if (role === 'teacher') navigate("/teacher/quiz-list");
                else navigate("/home"); // Mặc định
            }
        }, 1500);

      } else {
        toast.error(res.message || "Sai thông tin đăng nhập");
      }

    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.message || "Đăng nhập thất bại!";
      toast.error(errorMsg);
    }
  };

  return (
    <div className="login-container">
      <ToastContainer position="top-right" autoClose={3000} />
      <div className="login-card">
        <div className="login-banner">
          <div className="logo-placeholder">
              <img src={logo} alt="TalentHub Logo" className="logo-image" />
              <div className="logo-subtext">Kết nối nhân tài</div>
          </div>
          <p className="slogan">Tối ưu tuyển dụng</p>
        </div>

        <div className="login-content">
          <h2 className="welcome-heading">Chào mừng bạn đã trở lại</h2>
          
          <form className="login-form-new" onSubmit={handleSubmit}>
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
            
            <button type="submit" className="login-button">Đăng nhập</button>
          </form>

          <div className="social-login-section">
             {/* ... (giữ nguyên code social) ... */}
             <p className="or-text">HOẶC đăng nhập bằng</p>
             {/* ... */}
          </div>

          <div className="register-link-section">
            <p>Bạn chưa có tài khoản? <Link to="/register" className="register-link">Đăng ký ngay</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;