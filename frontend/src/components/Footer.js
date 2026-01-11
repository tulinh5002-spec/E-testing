import React from 'react';
import LogoImage from '../assets/image/E.png';
import zaloPayImg from '../assets/image/zalopay.png';
import vnpayImg from '../assets/image/vnpay.png';
import momoImg from '../assets/image/momo.png';
import appStoreImg from '../assets/image/appstore.png';
import googlePlayImg from '../assets/image/gooleplay.png';
import { FaFacebook, FaTiktok, FaYoutube } from 'react-icons/fa';
// Placeholder cho các hình ảnh (bạn cần thay thế bằng file import của mình)
// const zaloPayImg = 'https://via.placeholder.com/50x30?text=ZaloPay';
// const napasImg = 'https://via.placeholder.com/50x30?text=Napas';
// const momoImg = 'https://via.placeholder.com/50x30?text=Momo';
// const appStoreImg = 'https://via.placeholder.com/100x35?text=App+Store';
// const googlePlayImg = 'https://via.placeholder.com/100x35?text=Google+Play';

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        {/* === Hàng trên cùng: 4 cột === */}
        <div className="footer-top-grid">
          
          {/* Cột 1: Brand & Social */}
          <div className="footer-brand">
            <div className="logo-footer">
              <img src={LogoImage} alt="Logo" className="logo-img" />
            </div>
            <p className="footer-slogan">
              Nền tảng thi trắc nghiệm online tốt nhất
            </p>
            <div className="footer-socials">
              <div className="footer-socials">
              {/* 3. SỬ DỤNG COMPONENT ICON THAY THẾ */}
              <a href="#" aria-label="Facebook"><FaFacebook /></a>
              <a href="#" aria-label="TikTok"><FaTiktok /></a>
              <a href="#" aria-label="YouTube"><FaYoutube /></a>
            </div>
            </div>
          </div>

          {/* Cột 2: Sản phẩm dịch vụ */}
          <div className="footer-links">
            <h5 className="footer-title">Sản phẩm dịch vụ</h5>
            <ul className="footer-list">
              <li><a href="#">Ôn thi sinh viên</a></li>
              <li><a href="#">Tổ chức thi</a></li>
              <li><a href="#">Luyện thi THPT Quốc Gia</a></li>
            </ul>
          </div>

          {/* Cột 3: Tài nguyên */}
          <div className="footer-links">
            <h5 className="footer-title">Tài nguyên</h5>
            <ul className="footer-list">
              <li><a href="#">Tin tức</a></li>
              <li><a href="#">Kinh nghiệm ôn thi</a></li>
              <li><a href="#">Công cụ học tập</a></li>
              <li><a href="#">Tổng hợp đề thi</a></li>
              <li><a href="#">Cẩm nang ôn thi THPTQG</a></li>
              <li><a href="#">Hoạt động cộng đồng</a></li>
            </ul>
          </div>

          {/* Cột 4: Điều khoản */}
          <div className="footer-links">
            <h5 className="footer-title">Điều khoản & Chính sách</h5>
            <ul className="footer-list">
              <li><a href="#">Điều khoản sử dụng</a></li>
              <li><a href="#">Điều khoản bảo mật</a></li>
              <li><a href="#">Điều khoản hỗ trợ kỹ thuật</a></li>
              <li><a href="#">Chính sách sử dụng "Trợ lý AI"</a></li>
              <li><a href="#">Chính sách hoàn tiền</a></li>
            </ul>
          </div>
        </div>

        <hr className="footer-divider" />

        {/* === Hàng ở giữa: Thanh toán & Tải xuống === */}
        <div className="footer-middle-grid">
          <div className="footer-payment">
            <h5 className="footer-title">Thanh toán</h5>
            <div className="payment-icons">
              <img src={zaloPayImg} alt="ZaloPay" />
              <img src={vnpayImg} alt="Vnpay" />
              <img src={momoImg} alt="Momo" />
              {/* Bạn có thể thêm 1 ảnh Momo nữa nếu muốn */}
            </div>
          </div>
          <div className="footer-download">
            <h5 className="footer-title">Tải xuống</h5>
            <div className="download-badges">
              <a href="#"><img src={appStoreImg} alt="Download on the App Store" /></a>
              <a href="#"><img src={googlePlayImg} alt="Get it on Google Play" /></a>
            </div>
          </div>
        </div>

        <hr className="footer-divider" />

        {/* === Hàng cuối: Copyright === */}
        <div className="footer-bottom">
          <p>Copyright © 2022-2025 E-Technology Software</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;