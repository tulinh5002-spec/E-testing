import React, { useState, useEffect } from 'react';
import { FaTimes, FaSave } from 'react-icons/fa';

const EditStudentModal = ({ isOpen, onClose, student, onSave }) => {
    const [formData, setFormData] = useState({
        full_name: '',
        student_code: '',
        phone: '',
        email: '',
        gender: 'male' // Mặc định
    });

    // Load dữ liệu khi mở modal
    useEffect(() => {
        if (student) {
            setFormData({
                full_name: student.full_name || '',
                student_code: student.student_code || '',
                phone: student.phone || '',
                email: student.email || '',
                gender: student.gender || 'male'
            });
        }
    }, [student, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = () => {
        if (!formData.full_name.trim()) {
            alert("Tên học sinh không được để trống!");
            return;
        }
        onSave({ ...student, ...formData });
    };

    return (
        <div className="modal-overlay" style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
            <div className="modal-content" style={{
                background: 'white', padding: '25px', borderRadius: '12px', width: '500px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', borderBottom: '1px solid #eee', paddingBottom: '10px' }}>
                    <h3 style={{ margin: 0, color: '#1e3a8a' }}>Sửa thông tin học sinh</h3>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: '#666' }}><FaTimes /></button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {/* Hàng 1: Tên + Giới tính */}
                    <div style={{ display: 'flex', gap: '15px' }}>
                        <div style={{ flex: 2 }}>
                            <label className="input-label">Họ và tên <span style={{color:'red'}}>*</span></label>
                            <input type="text" className="input-field-modal" value={formData.full_name} onChange={(e) => setFormData({...formData, full_name: e.target.value})} />
                        </div>
                        
                    </div>
                    <div style={{ flex: 1 }}>
                            <label className="input-label">Giới tính</label>
                            <select className="input-field-modal" value={formData.gender} onChange={(e) => setFormData({...formData, gender: e.target.value})}>
                                <option value="male">Nam</option>
                                <option value="female">Nữ</option>
                            </select>
                        </div>

                    {/* Hàng 2: Mã SV + SĐT */}
                    <div style={{ display: 'flex', gap: '15px' }}>
                        
                        <div style={{ flex: 1 }}>
                            <label className="input-label">Số điện thoại</label>
                            <input type="text" className="input-field-modal" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
                        </div>
                    </div>

                    {/* Hàng 3: Email */}
                    <div>
                        <label className="input-label">Email</label>
                        <input type="email" className="input-field-modal" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '25px' }}>
                    <button onClick={onClose} style={{ padding: '8px 20px', borderRadius: '6px', border: '1px solid #ddd', background: 'white', cursor: 'pointer', fontWeight: 600 }}>Hủy</button>
                    <button onClick={handleSubmit} style={{ padding: '8px 20px', borderRadius: '6px', border: 'none', background: '#1e3a8a', color: 'white', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <FaSave /> Lưu thay đổi
                    </button>
                </div>
            </div>
            
            <style>{`
                .input-label { display: block; margin-bottom: 5px; font-weight: 600; font-size: 13px; color: #333; }
                .input-field-modal { width: 100%; padding: 10px; border-radius: 6px; border: 1px solid #ddd; outline: none; font-size: 14px; }
                .input-field-modal:focus { border-color: #1e3a8a; }
            `}</style>
        </div>
    );
};

export default EditStudentModal;