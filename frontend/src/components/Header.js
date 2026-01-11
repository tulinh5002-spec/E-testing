import React from 'react';
import { Link } from 'react-router-dom';
import LogoImage from '../assets/image/Logo E-Testing.png';

function Header() {
  // Danh sách các link nav
  const navItems = [
    'Tính năng', 'Khám phá đề thi', 'Tổ chức thi', 
    'Luyện thi THPT Quốc Gia', 'Bảng giá', 'Tin tức', 'Liên hệ'
  ];

  return (
    <header className="header">
      <div className="container header-container">
        {/* Logo */}
        <div className="logo">
          <img src={LogoImage} alt="EduQuiz Logo" className="logo-img" />
        </div>

        {/* Menu điều hướng */}
        <nav className="nav-menu">
          {navItems.map((item) => (
            <a href="#" key={item} className="nav-link">
              {item}
            </a>
          ))}
        </nav>

        {/* Nút hành động */}
        <div className="header-actions">
          <Link to="/login" className="btn btn-primary">
            Đăng nhập
          </Link>
        </div>
      </div>
    </header>
  );
}

export default Header;