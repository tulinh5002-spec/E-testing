import React, { useState } from 'react';
import '../components/styles/CreateClassModal.css';
import { FaTimes } from 'react-icons/fa';

const CreateClassModal = ({ isOpen, onClose, onSave }) => {
  const [className, setClassName] = useState('');
  const [schoolYear, setSchoolYear] = useState('2025 - 2026');
  const [group, setGroup] = useState('Khác');

  if (!isOpen) return null;

  const handleSave = (closeAfterSave = false) => {
    if (!className.trim()) {
      alert("Vui lòng nhập tên lớp!");
      return;
    }
    onSave({ name: className, year: schoolYear, group });
    setClassName('');
    if (closeAfterSave) onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content class-modal-wide" onClick={(e) => e.stopPropagation()}>

        {/* HEADER */}
        <div className="modal-header">
          <h3>Thêm lớp học</h3>
          <button className="close-btn" onClick={onClose}><FaTimes /></button>
        </div>

        {/* BODY – HIỂN THỊ THEO CHIỀU DỌC */}
        <div className="modal-body-flex">

          <div className="col-item">
            <label className="modal-label">Tên lớp</label>
            <input
              type="text"
              className="input-field-modal"
              placeholder="Nhập tên lớp"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
            />
          </div>

          <div className="col-item">
            <label className="modal-label">Năm học</label>
            <select
              className="input-select-modal"
              value={schoolYear}
              onChange={(e) => setSchoolYear(e.target.value)}
            >
              <option>2025 - 2026</option>
              <option>2024 - 2025</option>
              <option>2023 - 2024</option>
            </select>
          </div>

          <div className="col-item">
            <label className="modal-label">Chọn nhóm lớp</label>
            <div className="group-box-container">
              <label className="radio-label">
                <input
                  type="radio"
                  name="classGroup"
                  checked={group === 'Khác'}
                  onChange={() => setGroup('Khác')}
                />
                Khác
              </label>

              <button className="btn-link-add">
                + Thêm nhóm
              </button>
            </div>
          </div>

        </div>

        {/* FOOTER */}
        <div className="modal-footer-custom">
          <button className="btn-modal btn-gray" onClick={onClose}>Hủy</button>
          <button className="btn-modal btn-purple" onClick={() => handleSave(false)}>Lưu</button>
          <button className="btn-modal btn-blue" onClick={() => handleSave(true)}>Lưu và đóng</button>
        </div>

      </div>
    </div>
  );
};

export default CreateClassModal;
