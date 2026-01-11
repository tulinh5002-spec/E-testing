import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { FaTimes, FaFileExcel, FaUpload, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';
import '../pages/styles/ImportExcelModal.css';

const ImportExcelModal = ({ isOpen, onClose, onImport }) => {
    const [file, setFile] = useState(null);
    const [fileName, setFileName] = useState('');
    const [previewData, setPreviewData] = useState([]);
    const [validEmails, setValidEmails] = useState([]);
    const [invalidEmails, setInvalidEmails] = useState([]);
    const [className, setClassName] = useState('');
    
    // 🟢 Tạo danh sách năm học (10 năm: 5 năm trước -> 5 năm sau)
    const generateSchoolYears = () => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = -5; i <= 5; i++) {
            const startYear = currentYear + i;
            const endYear = startYear + 1;
            years.push(`${startYear}-${endYear}`);
        }
        return years;
    };
    
    const [schoolYear, setSchoolYear] = useState(() => {
        const currentYear = new Date().getFullYear();
        return `${currentYear}-${currentYear + 1}`;
    });
    
    const [step, setStep] = useState(1); // 1: Upload, 2: Confirm
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setFileName(selectedFile.name);
            parseExcelFile(selectedFile);
        }
    };

    // 🟢 Hàm kiểm tra email với server
    const checkEmailsWithServer = async (emailList) => {
        try {
            const response = await fetch('http://localhost:8081/api/users/check-emails', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    emails: emailList
                }),
                credentials: 'include'
            });

            const result = await response.json();
            
            if (result.success) {
                return {
                    existingEmails: result.data.existingEmails || [],
                    emailToUserId: result.data.emailToUserId || {},
                    emailToUserInfo: result.data.emailToUserInfo || {}
                };
            }
            return null;
        } catch (error) {
            console.error('❌ Lỗi kiểm tra email:', error);
            return null;
        }
    };

    // 🟢 Parse Excel và TỰ ĐỘNG kiểm tra email
    const parseExcelFile = async (file) => {
        setLoading(true);
        
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(worksheet);

                console.log('📊 Parsed Excel Data:', jsonData);

                // Lọc và chuẩn hóa dữ liệu
                const processedData = jsonData.map((row, index) => {
                    const emailKey = Object.keys(row).find(key => 
                        key.toLowerCase().includes('email')
                    );
                    
                    const nameKey = Object.keys(row).find(key => 
                        key.toLowerCase().includes('name') || 
                        key.toLowerCase().includes('tên') ||
                        key.toLowerCase().includes('họ')
                    );

                    const email = emailKey ? String(row[emailKey]).trim() : '';
                    const name = nameKey ? String(row[nameKey]).trim() : `Học sinh ${index + 1}`;

                    return {
                        email: email,
                        name: name,
                        rowNumber: index + 2,
                        isValid: validateEmail(email)
                    };
                }).filter(item => item.email);

                setPreviewData(processedData);
                
                // Tách valid và invalid emails
                const valid = processedData.filter(item => item.isValid);
                const invalid = processedData.filter(item => !item.isValid);
                
                setInvalidEmails(invalid);

                // 🟢 TỰ ĐỘNG KIỂM TRA với server ngay lập tức
                if (valid.length > 0) {
                    const emailList = valid.map(item => item.email);
                    const serverResult = await checkEmailsWithServer(emailList);
                    
                    if (serverResult) {
                        // Cập nhật trạng thái email có tồn tại trong hệ thống
                        const updatedValidEmails = valid.map(item => ({
                            ...item,
                            existsInSystem: serverResult.existingEmails.includes(item.email),
                            userId: serverResult.emailToUserId?.[item.email] || null,
                            userInfo: serverResult.emailToUserInfo?.[item.email] || null
                        }));

                        setValidEmails(updatedValidEmails);
                        
                        const existing = updatedValidEmails.filter(e => e.existsInSystem);
                        const notExisting = updatedValidEmails.filter(e => !e.existsInSystem);
                        
                        console.log(`✅ ${existing.length} email đã có tài khoản`);
                        console.log(`⚠️ ${notExisting.length} email chưa có tài khoản`);
                        
                        if (existing.length === 0) {
                            alert('⚠️ Không có email nào tồn tại trong hệ thống!\nVui lòng kiểm tra lại danh sách email.');
                            setStep(1);
                            setLoading(false);
                            return;
                        }
                    } else {
                        alert('Không thể kiểm tra email với server. Vui lòng thử lại!');
                        setLoading(false);
                        return;
                    }
                } else {
                    setValidEmails([]);
                }
                
                setStep(2); // Chuyển sang bước xác nhận
                
            } catch (error) {
                console.error('❌ Lỗi parse Excel:', error);
                alert('Lỗi đọc file Excel. Vui lòng kiểm tra định dạng file.');
            } finally {
                setLoading(false);
            }
        };
        reader.readAsArrayBuffer(file);
    };

    const validateEmail = (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    };

    const handleConfirmImport = async () => {
        if (!className.trim()) {
            alert('Vui lòng nhập tên lớp học!');
            return;
        }

        // Chỉ lấy những email đã có trong hệ thống
        const studentsToAdd = validEmails.filter(e => e.existsInSystem);

        if (studentsToAdd.length === 0) {
            alert('Không có học sinh nào để thêm vào lớp!');
            return;
        }

        const classData = {
            name: className,
            school_year: schoolYear,
            students: studentsToAdd.map(s => ({
                email: s.email,
                name: s.name,
                user_id: s.userId
            }))
        };

        onImport(classData);
        handleClose();
    };

    const handleClose = () => {
        setFile(null);
        setFileName('');
        setPreviewData([]);
        setValidEmails([]);
        setInvalidEmails([]);
        setClassName('');
        const currentYear = new Date().getFullYear();
        setSchoolYear(`${currentYear}-${currentYear + 1}`);
        setStep(1);
        setLoading(false);
        onClose();
    };

    const schoolYears = generateSchoolYears();

    return (
        <div className="modal-overlay">
            <div className="import-excel-modal">
                <div className="modal-header">
                    <h2>
                        <FaFileExcel style={{color: '#107C41'}} /> 
                        Tạo lớp từ file Excel
                    </h2>
                    <button className="close-btn" onClick={handleClose}>
                        <FaTimes />
                    </button>
                </div>

                <div className="modal-body">
                    {/* STEP 1: Upload File */}
                    {step === 1 && (
                        <div className="step-container">
                            <div className="upload-area">
                                <FaUpload size={48} color="#1e3a8a" />
                                <h3>Chọn file Excel</h3>
                                <p>Hỗ trợ định dạng: .xlsx, .xls</p>
                                <p className="hint">File cần có cột "Email" và "Name" (hoặc Tên)</p>
                                
                                {loading && (
                                    <div style={{margin: '20px 0', color: '#1e3a8a'}}>
                                        <div className="spinner" style={{
                                            border: '3px solid #f3f3f3',
                                            borderTop: '3px solid #1e3a8a',
                                            borderRadius: '50%',
                                            width: '40px',
                                            height: '40px',
                                            animation: 'spin 1s linear infinite',
                                            margin: '0 auto 10px'
                                        }}></div>
                                        <p>Đang xử lý và kiểm tra email...</p>
                                    </div>
                                )}
                                
                                <input 
                                    type="file" 
                                    accept=".xlsx,.xls" 
                                    onChange={handleFileChange}
                                    id="excel-upload"
                                    style={{display: 'none'}}
                                    disabled={loading}
                                />
                                <label 
                                    htmlFor="excel-upload" 
                                    className={`upload-btn ${loading ? 'disabled' : ''}`}
                                    style={{pointerEvents: loading ? 'none' : 'auto', opacity: loading ? 0.6 : 1}}
                                >
                                    <FaUpload /> {loading ? 'Đang xử lý...' : 'Chọn file'}
                                </label>
                                {fileName && <p className="file-selected">📄 {fileName}</p>}
                            </div>

                            <div className="excel-format-guide">
                                <h4>📋 Định dạng file Excel mẫu:</h4>
                                <table className="example-table">
                                    <thead>
                                        <tr>
                                            <th>Email</th>
                                            <th>Name</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>student1@example.com</td>
                                            <td>Nguyễn Văn A</td>
                                        </tr>
                                        <tr>
                                            <td>student2@example.com</td>
                                            <td>Trần Thị B</td>
                                        </tr>
                                    </tbody>
                                </table>
                                <p style={{marginTop: '10px', fontSize: '13px', color: '#666'}}>
                                    💡 <strong>Lưu ý:</strong> Hệ thống sẽ tự động kiểm tra email và chỉ thêm những học sinh đã có tài khoản vào lớp.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* STEP 2: Confirm & Create Class */}
                    {step === 2 && (
                        <div className="step-container">
                            <h3>Xác nhận tạo lớp</h3>

                            <div className="class-info-form">
                                <div className="form-group">
                                    <label>Tên lớp học: *</label>
                                    <input 
                                        type="text" 
                                        value={className}
                                        onChange={(e) => setClassName(e.target.value)}
                                        placeholder="Ví dụ: Lớp 10A1"
                                        required
                                    />
                                </div>

                                {/* 🟢 DROPDOWN CHỌN NĂM HỌC */}
                                <div className="form-group">
                                    <label>Năm học: *</label>
                                    <select 
                                        value={schoolYear}
                                        onChange={(e) => setSchoolYear(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '10px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '6px',
                                            fontSize: '14px',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        {schoolYears.map(year => (
                                            <option key={year} value={year}>
                                                {year}
                                            </option>
                                        ))}
                                    </select>
                                    <small style={{ color: '#6b7280', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                                        Chọn năm học cho lớp này
                                    </small>
                                </div>
                            </div>

                            <div className="validation-summary">
                                <div className="summary-item valid">
                                    <FaCheckCircle /> {validEmails.filter(e => e.existsInSystem).length} học sinh có tài khoản
                                </div>
                                {invalidEmails.length > 0 && (
                                    <div className="summary-item invalid">
                                        <FaExclamationTriangle /> {invalidEmails.length} email không hợp lệ
                                    </div>
                                )}
                                {validEmails.filter(e => !e.existsInSystem).length > 0 && (
                                    <div className="summary-item warning">
                                        <FaExclamationTriangle /> {validEmails.filter(e => !e.existsInSystem).length} email chưa có tài khoản (bỏ qua)
                                    </div>
                                )}
                            </div>

                            <div className="preview-table-container">
                                <h4 style={{marginBottom: '10px', fontSize: '14px', fontWeight: 600}}>
                                    Danh sách học sinh sẽ được thêm vào lớp:
                                </h4>
                                <table className="preview-table">
                                    <thead>
                                        <tr>
                                            <th>STT</th>
                                            <th>Email</th>
                                            <th>Tên</th>
                                            <th>Trạng thái</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {/* Hiển thị email có tài khoản trước */}
                                        {validEmails.filter(e => e.existsInSystem).map((item, idx) => (
                                            <tr key={`valid-${idx}`}>
                                                <td>{idx + 1}</td>
                                                <td>{item.email}</td>
                                                <td>{item.userInfo?.full_name || item.name}</td>
                                                <td>
                                                    <span className="badge success">✓ Có tài khoản</span>
                                                </td>
                                            </tr>
                                        ))}
                                        
                                        {/* Hiển thị email không hợp lệ */}
                                        {invalidEmails.map((item, idx) => (
                                            <tr key={`invalid-${idx}`} className="invalid-row">
                                                <td>-</td>
                                                <td>{item.email}</td>
                                                <td>{item.name}</td>
                                                <td>
                                                    <span className="badge error">✗ Email không hợp lệ</span>
                                                </td>
                                            </tr>
                                        ))}
                                        
                                        {/* Hiển thị email chưa có tài khoản */}
                                        {validEmails.filter(e => !e.existsInSystem).map((item, idx) => (
                                            <tr key={`notexist-${idx}`} className="warning-row">
                                                <td>-</td>
                                                <td>{item.email}</td>
                                                <td>{item.name}</td>
                                                <td>
                                                    <span className="badge warning">⚠ Chưa đăng ký</span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="step-actions">
                                <button className="btn-secondary" onClick={() => setStep(1)}>
                                    ← Quay lại
                                </button>
                                <button 
                                    className="btn-primary" 
                                    onClick={handleConfirmImport}
                                    disabled={!className.trim() || validEmails.filter(e => e.existsInSystem).length === 0}
                                >
                                    Tạo lớp học ({validEmails.filter(e => e.existsInSystem).length} học sinh)
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            
            {/* CSS cho spinner animation */}
            <style>{`
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default ImportExcelModal;