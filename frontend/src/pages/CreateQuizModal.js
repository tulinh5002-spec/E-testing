import React from 'react';
import '../pages/styles/CreateQuizModal.css';
import { useNavigate } from 'react-router-dom';

// 1. Import 3 hình ảnh mới
import aiIcon from '../assets/image/ai.png';
import vbIcon from '../assets/image/vb.png';
import textIcon from '../assets/image/text.png';

const CreateQuizModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  if (!isOpen) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h3>Tạo đề thi mới</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>

        <div className="modal-body">
          
          {/* Card 1: Trợ lý AI */}
          <div className="option-card ai-option">
            <div className="card-icon">
              <img src={aiIcon} alt="Trợ lý AI" />
            </div>
            <h4>Trợ lý AI</h4>
            <p>Tạo đề thi nhanh hơn với trợ lý AI</p>
          </div>

          {/* Card 2: Văn bản (Cái này sẽ có màu hồng cam khi hover) */}
          <div 
          className="option-card text-option"
           onClick={() => navigate('/create-quiz/text')}
          >
            
            
            <div className="card-icon">
               <img src={vbIcon} alt="Văn bản" />
            </div>
            <h4>Văn bản</h4>
            <p>Tạo đề thi nhanh bằng cách soạn thảo văn bản</p>
          </div>

          {/* Card 3: Trình soạn thảo */}
          <div className="option-card editor-option"
           onClick={() => navigate('/create-quiz/editor')}
            >
            <div className="card-icon">
               <img src={textIcon} alt="Trình soạn thảo" />
            </div>
            <h4>Trình soạn thảo</h4>
            <p>Tạo đề thi từ đầu và chỉnh sửa thủ công</p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default CreateQuizModal;