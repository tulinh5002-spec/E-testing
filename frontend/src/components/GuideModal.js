import React from 'react'; 
import '../components/styles/GuideModal.css'; // File CSS sẽ tạo ở bước 2
import { FaCopy, FaTimes } from 'react-icons/fa'; 
import { toast } from 'react-toastify';

const GuideModal = ({ isOpen, onClose }) => {
  // Text mẫu để hiển thị và copy
  const exampleText = `'Phần 1

When we went back to the bookstore, the bookseller _ the book we wanted.
A. sold
*B. had sold
C. sells
D. has sold

By the end of last summer, the farmers _ all the crop.
A. harvested
*B. had harvested
C. harvest
D. are harvested`;

  const handleCopy = () => {
    navigator.clipboard.writeText(exampleText);
    toast.success("Đã sao chép mẫu vào bộ nhớ tạm!");
  };

  if (!isOpen) return null;

  return (
    <div className="guide-modal-overlay" onClick={onClose}>
      <div className="guide-modal-content" onClick={(e) => e.stopPropagation()}>
        
        {/* HEADER */}
        <div className="guide-header">
          <h3>Cấu trúc soạn thảo câu hỏi bằng văn bản</h3>
          <button className="guide-close-btn" onClick={onClose}><FaTimes /></button>
        </div>

        {/* BODY (Cuộn được) */}
        <div className="guide-body">
          
          {/* Phần Quy tắc */}
          <div className="guide-section">
            <h4>Quy tắc soạn câu hỏi</h4>
            <ul className="guide-rules">
              <li>- Để tạo phần thi mới, viết dấu nháy [ <strong>'</strong> ] ở đầu dòng</li>
              <li>- Mỗi câu hỏi cách nhau <strong>1 dòng</strong> hoặc <strong>nhiều dòng</strong></li>
              <li>- Đáp án đúng là đáp án có dấu <strong>*</strong> đằng trước</li>
              <li>- Nếu muốn xuống dòng trong câu hỏi hoặc đáp án thì bạn cần bổ sung thêm ký tự <strong>&lt;br /&gt;</strong> tại điểm muốn xuống dòng</li>
              <li>- Nếu câu hỏi sai cấu trúc trên, hệ thống sẽ báo lỗi và câu hỏi không được hiển thị</li>
            </ul>
          </div>

          {/* Phần Tab (Ví dụ và hướng dẫn chi tiết) */}
          <div className="guide-section">
            <h4>Ví dụ và hướng dẫn chi tiết từng loại câu hỏi:</h4>
            <div className="guide-tabs">
              {/* ĐÃ SỬA LỖI: Tất cả các tab là <button> để tránh lỗi A11Y */}
              <button className="guide-tab active">Dạng 1 đáp án</button> 
              <button className="guide-tab">Dạng nhiều đáp án</button>   
              <button className="guide-tab">Dạng điền từ</button>         
              <button className="guide-tab">Dạng đọc hiểu</button>
            </div>
          </div>

          {/* Khung hiển thị code mẫu */}
          <div className="code-preview-box">
            <pre>{exampleText}</pre>
          </div>

          {/* Nút Copy */}
          <div className="guide-actions">
            <button className="btn-copy" onClick={handleCopy}>
              <FaCopy /> Copy
            </button>
          </div>

          {/* Footer */}
          <div className="guide-footer-text">
            <p>Hãy sao chép cấu trúc văn bản trên và dán vào phần soạn thảo để xem trước câu hỏi nhé!</p>
            <p className="blog-link">
              Xem Blog hướng dẫn chi tiết : <span className="link-placeholder">🔗 Xem ngay</span> {/* ĐÃ SỬA LỖI: Thay <a> bằng <span> */}
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default GuideModal;