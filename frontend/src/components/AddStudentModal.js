import React, { useState } from 'react';
import '../components/styles/AddStudentModal.css'; 
import { FaTimes, FaUserPlus } from 'react-icons/fa';
import { toast } from 'react-toastify';

const AddStudentModal = ({ isOpen, onClose, onAdd }) => {
  const [emails, setEmails] = useState([]); // Mảng chứa các email đã nhập (các thẻ)
  const [inputValue, setInputValue] = useState(''); // Giá trị đang gõ
  const [error, setError] = useState('');

  if (!isOpen) return null;

  // Hàm kiểm tra định dạng email đơn giản
  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Xử lý khi nhấn phím trong ô input
  const handleKeyDown = (e) => {
    // Nếu nhấn Enter, Tab hoặc dấu phẩy
    if (['Enter', 'Tab', ','].includes(e.key)) {
      e.preventDefault();
      
      const emailToAdd = inputValue.trim();

      if (emailToAdd) {
        if (!isValidEmail(emailToAdd)) {
          setError(`"${emailToAdd}" không phải là email hợp lệ.`);
          return;
        }

        if (emails.includes(emailToAdd)) {
          setError('Email này đã được thêm rồi.');
          setInputValue(''); // Xóa text trùng đi
          return;
        }

        // Thêm vào mảng và reset ô input
        setEmails([...emails, emailToAdd]);
        setInputValue('');
        setError('');
      }
    }

    // Nếu nhấn Backspace mà ô input rỗng -> xóa thẻ cuối cùng (UX tốt hơn)
    if (e.key === 'Backspace' && !inputValue && emails.length > 0) {
      const newEmails = [...emails];
      newEmails.pop();
      setEmails(newEmails);
    }
  };

  // Xử lý xóa một thẻ email cụ thể
  const removeEmail = (indexToRemove) => {
    setEmails(emails.filter((_, index) => index !== indexToRemove));
  };

  // Xử lý khi Paste một danh sách dài
  const handlePaste = (e) => {
    e.preventDefault();
    const paste = e.clipboardData.getData('text');
    // Tách theo dấu phẩy, khoảng trắng, hoặc xuống dòng
    const pastedEmails = paste.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/gi);

    if (pastedEmails) {
      // Lọc các email chưa có trong danh sách
      const uniqueEmails = pastedEmails.filter(email => !emails.includes(email));
      setEmails([...emails, ...uniqueEmails]);
      setInputValue('');
    }
  };

  const handleSubmit = () => {
    // Nếu trong ô input vẫn còn chữ (người dùng quên chưa bấm Enter), ta tự add luôn
    let finalEmails = [...emails];
    if (inputValue.trim()) {
       if (isValidEmail(inputValue.trim()) && !emails.includes(inputValue.trim())) {
          finalEmails.push(inputValue.trim());
       }
    }

    if (finalEmails.length === 0) {
      toast.warn("Vui lòng nhập ít nhất một email!");
      return;
    }

    // Gửi danh sách email ra ngoài
    onAdd(finalEmails);
    
    // Reset form
    setEmails([]);
    setInputValue('');
    setError('');
  };

  const handleClose = () => {
      setEmails([]);
      setInputValue('');
      setError('');
      onClose();
  }

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content student-modal-simple" onClick={(e) => e.stopPropagation()}>
        
        {/* HEADER */}
        <div className="modal-header-simple">
            <h3>Thêm học sinh vào lớp</h3>
            <button className="close-btn" onClick={handleClose}><FaTimes /></button>
        </div>

        {/* BODY */}
        <div className="modal-body-simple">
            <div className="form-group">
                <label className="label-bold">Nhập danh sách Email</label>
                
                {/* Vùng nhập liệu dạng Tags */}
                <div className="tag-input-container" onClick={() => document.getElementById('email-tag-input').focus()}>
                    {emails.map((email, index) => (
                        <div key={index} className="email-tag">
                            {email}
                            <span className="remove-tag-btn" onClick={(e) => { e.stopPropagation(); removeEmail(index); }}>
                                <FaTimes size={10} />
                            </span>
                        </div>
                    ))}
                    
                    <input 
                        id="email-tag-input"
                        className="tag-input-field"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onPaste={handlePaste}
                        placeholder={emails.length === 0 ? "Nhập email và nhấn Enter..." : ""}
                        autoComplete="off"
                    />
                </div>
                
                {error && <p className="error-text">{error}</p>}

                <p className="hint-text" style={{marginTop: '10px'}}>
                    * Nhập email xong nhấn <b>Enter</b> hoặc <b>dấu phẩy</b> để thêm.<br/>
                    * Có thể copy paste nhiều email cùng lúc.
                </p>
            </div>
        </div>

        {/* FOOTER */}
        <div className="modal-footer-simple">
            <button className="btn-cancel-simple" onClick={handleClose}>Hủy bỏ</button>
            <button className="btn-confirm-simple" onClick={handleSubmit}>
                <FaUserPlus /> Thêm ngay ({emails.length + (inputValue ? 1 : 0)})
            </button>
        </div>

      </div>
    </div>
  );
};

export default AddStudentModal;