import React, { useState } from 'react';
import { FaChevronRight, FaChevronDown, FaEllipsisH } from 'react-icons/fa';

function ClassCard({ classData }) {
  // State để đóng/mở 2 tab
  const [isExamsOpen, setIsExamsOpen] = useState(false);
  const [isNewsOpen, setIsNewsOpen] = useState(false);

  // Hàm hiển thị màu trạng thái
  const getStatusClass = (status) => {
    if (status === 'Sắp diễn ra') return 'status-upcoming';
    if (status === 'Đang mở') return 'status-open';
    if (status === 'Đã đóng') return 'status-closed';
    return '';
  };

  return (
    <div className="class-card">
      <div className="card-header">
        <div className="card-avatar">NT</div>
        <div className="card-title">
          <h4>{classData.title}</h4>
          <p>Cô {classData.teacher}</p>
        </div>
        <button className="icon-btn"><FaEllipsisH /></button>
      </div>

      <div className="card-details">
        <span>Sĩ số: {classData.studentCount}</span>
        <span>Năm học: {classData.year}</span>
      </div>

      {/* --- PHẦN HIỂN THỊ BÀI THI (Theo yêu cầu của bạn) --- */}
      <div className="card-toggle-section">
        <button 
          className="toggle-header" 
          onClick={() => setIsExamsOpen(!isExamsOpen)}
        >
          <span>Bài tập, Đề thi chưa làm ({classData.exams.length} đề thi)</span>
          {isExamsOpen ? <FaChevronDown /> : <FaChevronRight />}
        </button>

        {isExamsOpen && (
          <div className="toggle-content exam-list">
            {classData.exams.map(exam => (
              <div className="exam-item" key={exam.id}>
                <div className="exam-info">
                  <strong>{exam.name}</strong>
                  <small>Hạn nộp: {exam.dueDate}</small>
                </div>
                <span className={`exam-status ${getStatusClass(exam.status)}`}>
                  {exam.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* -------------------------------------------------- */}

      <div className="card-toggle-section">
        <button 
          className="toggle-header"
          onClick={() => setIsNewsOpen(!isNewsOpen)}
        >
          <span>Bảng tin</span>
          {isNewsOpen ? <FaChevronDown /> : <FaChevronRight />}
        </button>

        {isNewsOpen && (
          <div className="toggle-content empty-state">
            <span className="empty-icon">...</span> {/* Placeholder icon */ }
            <p>Chưa có bản tin nào!</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ClassCard;