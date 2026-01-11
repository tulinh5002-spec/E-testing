// frontend/src/components/SubmissionSuccessModal.js
import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/SubmissionSuccessModal.css';

const SubmissionSuccessModal = ({ 
  isOpen, 
  onClose, 
  result 
}) => {
  const navigate = useNavigate();
  
  if (!isOpen || !result) return null;

  const { 
    score, 
    correct_answers, 
    total_questions, 
    time_taken,
    submissionId 
  } = result;

  // Format thời gian
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes} phút ${remainingSeconds} giây`;
  };

  // Tính phần trăm
  const percentage = total_questions > 0 ? (correct_answers / total_questions) * 100 : 0;

  // Xác định màu sắc dựa trên điểm số
  const getScoreColor = () => {
    if (percentage >= 80) return '#22c55e'; // Xanh lá - Giỏi
    if (percentage >= 60) return '#3b82f6'; // Xanh dương - Khá
    if (percentage >= 40) return '#f59e0b'; // Vàng - Trung bình
    return '#ef4444'; // Đỏ - Yếu
  };

  // Xác định đánh giá dựa trên điểm số
  const getRatingText = () => {
    if (percentage >= 90) return 'Xuất sắc! 🎯';
    if (percentage >= 80) return 'Rất tốt! 👍';
    if (percentage >= 70) return 'Tốt! 👏';
    if (percentage >= 60) return 'Khá! 💪';
    if (percentage >= 50) return 'Trung bình! 📚';
    if (percentage >= 40) return 'Cần cố gắng! 🤔';
    return 'Hãy ôn tập lại! 💤';
  };

  // Hàm xem kết quả chi tiết
  const handleViewResults = () => {
    if (submissionId) {
      console.log(`🔍 Đang chuyển đến kết quả chi tiết: /quiz/results/${submissionId}`);
      navigate(`/quiz/results/${submissionId}`);
    }
  };

  const scoreColor = getScoreColor();

  return (
    <div className="modal-overlay">
      <div className="success-modal">
        {/* Header */}
        <div className="modal-header">
          <div className="success-icon">🎉</div>
          <h2 className="modal-title">Nộp Bài Thành Công!</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        {/* Nội dung chính */}
        <div className="modal-content">
          {/* Điểm số căn giữa nổi bật */}
          <div className="score-display" style={{ color: scoreColor, borderColor: scoreColor }}>
            <div className="score-number">{score.toFixed(1)}</div>
            <div className="score-label">ĐIỂM</div>
          </div>

          {/* Thông tin kết quả */}
          <div className="result-info">
            <div className="info-row">
              <span className="info-label">Số câu đúng:</span>
              <span className="info-value correct">{correct_answers}/{total_questions}</span>
            </div>
            
            <div className="info-row">
              <span className="info-label">Tỷ lệ:</span>
              <span className="info-value percentage">{percentage.toFixed(1)}%</span>
            </div>

            <div className="info-row">
              <span className="info-label">Thời gian:</span>
              <span className="info-value time">{formatTime(time_taken)}</span>
            </div>
          </div>

          {/* Tiến trình và đánh giá */}
          <div className="progress-rating-container">
            <div className="progress-section">
              <div className="section-label">Tiến trình làm bài</div>
              <div className="progress-text">{percentage.toFixed(1)}%</div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ 
                    width: `${percentage}%`,
                    backgroundColor: scoreColor
                  }}
                ></div>
              </div>
            </div>

            <div className="rating-section">
              <div className="rating-label">Đánh giá:</div>
              <div className="rating-text">{getRatingText()}</div>
            </div>
          </div>

          {/* Nút hành động */}
          <div className="modal-actions">
            <button className="btn-secondary" onClick={onClose}>
              Quay Về Trang Chủ
            </button>
            <button className="btn-primary" onClick={handleViewResults}>
              Xem Kết Quả Chi Tiết
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SubmissionSuccessModal;