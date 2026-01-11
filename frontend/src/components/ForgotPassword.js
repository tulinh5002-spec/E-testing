// frontend/src/components/ForgotPassword.js

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faArrowLeft, 
  faEnvelope, 
  faKey, 
  faCheckCircle,
  faLock,
  faShieldAlt
} from '@fortawesome/free-solid-svg-icons';
import '../styles/ForgotPassword.css';
import { requestPasswordReset, verifyResetCode, resetPassword } from '../api';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Nhập email, 2: Nhập mã xác nhận, 3: Đặt mật khẩu mới
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' hoặc 'error'
  const [countdown, setCountdown] = useState(0);
  const [emailVerified, setEmailVerified] = useState('');

// Gửi yêu cầu đặt lại mật khẩu
const handleRequestReset = async (e) => {
  e.preventDefault();
  if (!email) {
    showMessage('Vui lòng nhập email', 'error');
    return;
  }

  setIsLoading(true);
  try {
    const response = await requestPasswordReset(email); // ✅ đúng: gọi API gửi mã
    showMessage(response.message || 'Mã xác nhận đã được gửi đến email của bạn', 'success');
    setEmailVerified(email);
    setStep(2);
    startCountdown(300); // 5 phút
  } catch (error) {
    showMessage(error.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại', 'error');
  } finally {
    setIsLoading(false);
  }
};


  // Xác minh mã đặt lại
  const handleVerifyCode = async (e) => {
    e.preventDefault();
    if (!resetCode) {
      showMessage('Vui lòng nhập mã xác nhận', 'error');
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await verifyResetCode( resetCode);
      showMessage(response.message || 'Mã xác nhận hợp lệ', 'success');
      setStep(3);
    } catch (error) {
      showMessage(error.response?.data?.message || 'Mã xác nhận không hợp lệ', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Đặt mật khẩu mới
  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    if (!newPassword || !confirmPassword) {
      showMessage('Vui lòng nhập đầy đủ thông tin', 'error');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      showMessage('Mật khẩu xác nhận không khớp', 'error');
      return;
    }
    
    if (newPassword.length < 6) {
      showMessage('Mật khẩu phải có ít nhất 6 ký tự', 'error');
      return;
    }
    
    setIsLoading(true);
    try {
    const response = await resetPassword(emailVerified, newPassword);
      showMessage(response.message || 'Đặt lại mật khẩu thành công', 'success');
      
      // Tự động chuyển về trang đăng nhập sau 3 giây
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (error) {
      showMessage(error.response?.data?.message || 'Có lỗi xảy ra', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Hiển thị thông báo
  const showMessage = (text, type) => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => {
      setMessage('');
      setMessageType('');
    }, 5000);
  };

  // Bộ đếm thời gian
  const startCountdown = (seconds) => {
    setCountdown(seconds);
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Định dạng thời gian
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Gửi lại mã xác nhận
  const handleResendCode = () => {
    if (countdown > 0) {
      showMessage(`Vui lòng đợi ${formatTime(countdown)} trước khi gửi lại`, 'error');
      return;
    }
    handleRequestReset({ preventDefault: () => {} });
  };

  return (
    <div className="forgot-password-container">
      <div className="forgot-password-card">
        {/* Header */}
        <div className="forgot-password-header">
          <button 
            className="back-button"
            onClick={() => step === 1 ? navigate('/login') : setStep(step - 1)}
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Quay lại</span>
          </button>
          <div className="header-title">
            <FontAwesomeIcon icon={faShieldAlt} className="title-icon" />
            <h2>Quên mật khẩu</h2>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="forgot-password-steps">
          <div className={`step ${step >= 1 ? 'active' : ''}`}>
            <div className="step-number">1</div>
            <div className="step-label">Xác thực email</div>
          </div>
          <div className={`step-connector ${step >= 2 ? 'active' : ''}`}></div>
          <div className={`step ${step >= 2 ? 'active' : ''}`}>
            <div className="step-number">2</div>
            <div className="step-label">Nhập mã xác nhận</div>
          </div>
          <div className={`step-connector ${step >= 3 ? 'active' : ''}`}></div>
          <div className={`step ${step >= 3 ? 'active' : ''}`}>
            <div className="step-number">3</div>
            <div className="step-label">Đặt mật khẩu mới</div>
          </div>
        </div>

        {/* Message Alert */}
        {message && (
          <div className={`message-alert ${messageType}`}>
            <FontAwesomeIcon icon={messageType === 'success' ? faCheckCircle : faKey} />
            <span>{message}</span>
          </div>
        )}

        {/* Step 1: Nhập email */}
        {step === 1 && (
          <form className="forgot-password-form" onSubmit={handleRequestReset}>
            <div className="form-description">
              <p>Nhập địa chỉ email đã đăng ký tài khoản. Chúng tôi sẽ gửi mã xác nhận đến email của bạn.</p>
            </div>

            <div className="form-group">
              <label htmlFor="email">
                <FontAwesomeIcon icon={faEnvelope} />
                <span>Email *</span>
              </label>
              <div className="input-with-icon">
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Nhập email của bạn"
                  required
                />
                <FontAwesomeIcon icon={faEnvelope} className="input-icon" />
              </div>
            </div>

            <button 
              type="submit" 
              className="submit-button"
              disabled={isLoading}
            >
              {isLoading ? 'Đang xử lý...' : 'Gửi mã xác nhận'}
            </button>

            <div className="form-footer">
              <p>Nhớ mật khẩu? <a href="/login">Đăng nhập ngay</a></p>
            </div>
          </form>
        )}

        {/* Step 2: Nhập mã xác nhận */}
        {step === 2 && (
          <form className="forgot-password-form" onSubmit={handleVerifyCode}>
            <div className="form-description">
              <p>Mã xác nhận đã được gửi đến <strong>{emailVerified}</strong></p>
              <p>Vui lòng kiểm tra email và nhập mã 6 số bên dưới.</p>
            </div>

            <div className="form-group">
              <label htmlFor="resetCode">
                <FontAwesomeIcon icon={faKey} />
                <span>Mã xác nhận *</span>
              </label>
              <div className="input-with-icon">
                <input
                  type="text"
                  id="resetCode"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="Nhập mã 6 số"
                  maxLength="6"
                  required
                />
                <FontAwesomeIcon icon={faKey} className="input-icon" />
              </div>
              {countdown > 0 && (
                <div className="countdown-timer">
                  Mã sẽ hết hạn sau: <span>{formatTime(countdown)}</span>
                </div>
              )}
            </div>

            <div className="resend-code">
              <span>Không nhận được mã?</span>
              <button 
                type="button" 
                className="resend-button"
                onClick={handleResendCode}
                disabled={countdown > 0}
              >
                Gửi lại mã {countdown > 0 && `(${formatTime(countdown)})`}
              </button>
            </div>

            <button 
              type="submit" 
              className="submit-button"
              disabled={isLoading}
            >
              {isLoading ? 'Đang xác minh...' : 'Xác minh mã'}
            </button>
          </form>
        )}

        {/* Step 3: Đặt mật khẩu mới */}
        {step === 3 && (
          <form className="forgot-password-form" onSubmit={handleResetPassword}>
            <div className="form-description">
              <p>Vui lòng đặt mật khẩu mới cho tài khoản của bạn.</p>
            </div>

            <div className="form-group">
              <label htmlFor="newPassword">
                <FontAwesomeIcon icon={faLock} />
                <span>Mật khẩu mới *</span>
              </label>
              <div className="input-with-icon">
                <input
                  type="password"
                  id="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới"
                  minLength="6"
                  required
                />
                <FontAwesomeIcon icon={faLock} className="input-icon" />
              </div>
              <div className="password-hint">
                Mật khẩu phải có ít nhất 6 ký tự
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">
                <FontAwesomeIcon icon={faLock} />
                <span>Xác nhận mật khẩu *</span>
              </label>
              <div className="input-with-icon">
                <input
                  type="password"
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  required
                />
                <FontAwesomeIcon icon={faLock} className="input-icon" />
              </div>
              {newPassword && confirmPassword && newPassword !== confirmPassword && (
                <div className="password-error">Mật khẩu không khớp</div>
              )}
              {newPassword && confirmPassword && newPassword === confirmPassword && (
                <div className="password-success">Mật khẩu khớp</div>
              )}
            </div>

            <div className="password-strength">
              <div className={`strength-bar ${newPassword.length >= 6 ? 'strong' : newPassword.length > 0 ? 'weak' : ''}`}></div>
              <div className="strength-text">
                {newPassword.length === 0 ? 'Độ mạnh mật khẩu' : 
                 newPassword.length < 6 ? 'Mật khẩu yếu' : 'Mật khẩu mạnh'}
              </div>
            </div>

            <button 
              type="submit" 
              className="submit-button"
              disabled={isLoading || !newPassword || !confirmPassword || newPassword !== confirmPassword}
            >
              {isLoading ? 'Đang xử lý...' : 'Đặt lại mật khẩu'}
            </button>

            <div className="form-footer">
              <p>Sau khi đặt lại mật khẩu, bạn sẽ được chuyển đến trang đăng nhập.</p>
            </div>
          </form>
        )}

        {/* Support Info */}
        <div className="support-info">
          <p><strong>Cần hỗ trợ?</strong></p>
          <p>Liên hệ quản trị viên: <a href="mailto:support@example.com">support@example.com</a></p>
          <p>Hotline: <strong>1900 1234</strong></p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;