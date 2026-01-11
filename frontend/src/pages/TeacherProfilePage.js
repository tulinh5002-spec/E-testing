import React, { useState, useEffect, useRef } from 'react'; 
import { useNavigate } from 'react-router-dom';
import '../styles/UserProfile.css'; // Sử dụng lại CSS của học sinh
import '../pages/styles/QuizList.teacher.css'; // CSS cho layout chung
import { getMe, updateProfileWithImage, updatePassword } from '../api'; 
import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif';
import { FaChalkboardTeacher, FaUserCircle, FaLock } from 'react-icons/fa';

const sidebarItems = [
    { name: 'Cá nhân', icon: '👤' },
    { name: 'Khám phá đề thi', icon: '🔍' },
    {
        name: 'Quản lý', icon: '⚙️', subItems: [
            { name: 'Bài tập', icon: '📝', path: '/teacher/exercises', active: false },
            { name: 'Đề thi', icon: '📄', path: '/teacher/quiz-list', active: false },
            { name: 'Lớp học', icon: <FaChalkboardTeacher />, path: '/teacher/class-list', active: false },
            { name: 'Chuyên mục', icon: '📚', path: '/categories' },
            { name: 'Cài đặt', icon: '🔧', path: '/settings' },
        ]
    },
];

const TeacherProfilePage = () => {
    const navigate = useNavigate();
    const [userData, setUserData] = useState({});
    const [loading, setLoading] = useState(true); 
    const [activeTab, setActiveTab] = useState('profile');
    const [isSaving, setIsSaving] = useState(false);
    const [previewUrl, setPreviewUrl] = useState(null); 
    const fileInputRef = useRef(null); 
    
    // State cho form đổi mật khẩu
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [passwordErrors, setPasswordErrors] = useState({});
    const [passwordSuccess, setPasswordSuccess] = useState('');

    // 1. TẢI DỮ LIỆU
    useEffect(() => {
        const fetchUserData = async () => {
            setLoading(true);
            try {
                const fetchedData = await getMe();
                
                setUserData({
                    email: fetchedData.user.email || '',
                    phone: fetchedData.user.phone || '',
                    full_name: fetchedData.user.full_name || '',
                    gender: fetchedData.user.gender || 'Nam',
                    dob: fetchedData.user.dob ? fetchedData.user.dob.substring(0, 10) : '', 
                    avatar_url: fetchedData.user.avatar_url ? `http://localhost:8081${fetchedData.user.avatar_url}` : null,
                    role: fetchedData.user.role || 'Giảng viên',
                    // Thêm thông tin đặc thù của giảng viên
                    department: fetchedData.user.department || '',
                    employee_code: fetchedData.user.employee_code || '',
                });

            } catch (error) {
                console.error("Lỗi khi tải thông tin giảng viên:", error);
                setUserData({});
            } finally {
                setLoading(false);
            }
        };

        fetchUserData();
    }, [navigate]);

    // 2. HANDLER THAY ĐỔI DỮ LIỆU HỒ SƠ
    const handleChange = (e) => {
        const { name, value } = e.target;
        setUserData(prev => ({ ...prev, [name]: value }));
    };

    // HANDLER THAY ĐỔI MẬT KHẨU
    const handlePasswordChange = (e) => {
        const { name, value } = e.target;
        setPasswordData(prev => ({ ...prev, [name]: value }));
        setPasswordErrors(prev => ({ ...prev, [name]: '' }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                alert('Kích thước ảnh không được vượt quá 5MB');
                return;
            }
            
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
            setUserData(prev => ({ ...prev, avatar_file: file }));
            e.target.value = null; 
        }
    };
    
    // 3. LƯU THÔNG TIN HỒ SƠ
    const handleSave = async (e) => {
        e.preventDefault();
        setIsSaving(true);

        const formData = new FormData();
        formData.append('full_name', userData.full_name || '');
        formData.append('phone', userData.phone || '');
        formData.append('gender', userData.gender || ''); 
        formData.append('dob', userData.dob || '');
        formData.append('department', userData.department || '');
        formData.append('employee_code', userData.employee_code || '');

        if (userData.avatar_file) {
            formData.append('avatar', userData.avatar_file); 
        }

        try {
            const response = await updateProfileWithImage(formData);
            
            let newAvatarUrl = response.new_avatar_url ? 
                `http://localhost:8081${response.new_avatar_url}` : userData.avatar_url;
            
            setUserData(prev => ({ 
                ...prev, 
                avatar_url: newAvatarUrl, 
                avatar_file: null
            }));
            
            setPreviewUrl(null); 
            alert('Thông tin đã được lưu thành công!');

        } catch (error) {
            console.error("Lưu thất bại:", error.response ? error.response.data : error.message);
            alert('Lưu thất bại: ' + (error.response?.data?.message || 'Lỗi kết nối'));
        } finally {
            setIsSaving(false);
        }
    };
    
    // 4. XỬ LÝ ĐỔI MẬT KHẨU
    const handleChangePassword = async (e) => {
        e.preventDefault();
        setPasswordErrors({});
        setPasswordSuccess('');

        const errors = {};
        
        if (!passwordData.currentPassword) {
            errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại';
        }
        
        if (!passwordData.newPassword) {
            errors.newPassword = 'Vui lòng nhập mật khẩu mới';
        } else if (passwordData.newPassword.length < 6) {
            errors.newPassword = 'Mật khẩu mới phải có ít nhất 6 ký tự';
        }
        
        if (!passwordData.confirmPassword) {
            errors.confirmPassword = 'Vui lòng xác nhận mật khẩu mới';
        } else if (passwordData.newPassword !== passwordData.confirmPassword) {
            errors.confirmPassword = 'Mật khẩu xác nhận không khớp';
        }
        
        if (passwordData.currentPassword && passwordData.newPassword && 
            passwordData.currentPassword === passwordData.newPassword) {
            errors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại';
        }
        
        if (Object.keys(errors).length > 0) {
            setPasswordErrors(errors);
            return;
        }

        setIsSaving(true);
        
        try {
            await updatePassword({
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            });
            
            setPasswordSuccess('Đổi mật khẩu thành công!');
            setPasswordData({
                currentPassword: '',
                newPassword: '',
                confirmPassword: ''
            });
            
            setTimeout(() => {
                setPasswordSuccess('');
            }, 5000);
            
        } catch (error) {
            const errorMessage = error.response?.data?.message || 'Có lỗi xảy ra';
            
            if (error.response?.status === 401) {
                setPasswordErrors({ currentPassword: 'Mật khẩu hiện tại không đúng' });
            } else {
                alert(errorMessage);
            }
        } finally {
            setIsSaving(false);
        }
    };
    
    // 5. RENDER FORM HỒ SƠ GIẢNG VIÊN
    const renderProfileForm = () => (
        <form onSubmit={handleSave} className="profile-form">
            <div className="form-row">
                <div className="form-group half">
                    <label htmlFor="email">Email *</label>
                    <input 
                        type="email" 
                        id="email" 
                        name="email" 
                        value={userData.email || ''} 
                        readOnly
                        className="input-readonly"
                    />
                </div>
                <div className="form-group half">
                    <label htmlFor="phone">Điện thoại di động *</label>
                    <input 
                        type="text" 
                        id="phone" 
                        name="phone" 
                        value={userData.phone || ''} 
                        onChange={handleChange} 
                        placeholder="Nhập số điện thoại"
                    />
                </div>
            </div>

            <div className="form-row">
                <div className="form-group half">
                    <label htmlFor="full_name">Họ và tên *</label>
                    <input 
                        type="text" 
                        id="full_name" 
                        name="full_name" 
                        value={userData.full_name || ''} 
                        onChange={handleChange}
                        placeholder="Nhập họ tên đầy đủ"
                    />
                </div>
                <div className="form-group half">
                    <label htmlFor="employee_code">Mã giảng viên</label>
                    <input 
                        type="text" 
                        id="employee_code" 
                        name="employee_code" 
                        value={userData.employee_code || ''} 
                        onChange={handleChange}
                        placeholder="Nhập mã giảng viên"
                    />
                </div>
            </div>

            <div className="form-row">
                <div className="form-group half">
                    <label htmlFor="gender">Giới tính *</label>
                    <select 
                        id="gender" 
                        name="gender" 
                        value={userData.gender || 'Nam'} 
                        onChange={handleChange}
                    >
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                        <option value="Khác">Khác</option>
                    </select>
                </div>
                <div className="form-group half">
                    <label htmlFor="dob">Ngày sinh *</label>
                    <input 
                        type="date" 
                        id="dob" 
                        name="dob" 
                        value={userData.dob || ''} 
                        onChange={handleChange} 
                        className="input-date"
                    />
                    <span className="date-icon">📅</span>
                </div>
            </div>

            <div className="form-row">
                <div className="form-group half">
                    <label htmlFor="department">Khoa/Bộ môn</label>
                    <input 
                        type="text" 
                        id="department" 
                        name="department" 
                        value={userData.department || ''} 
                        onChange={handleChange}
                        placeholder="VD: Công nghệ thông tin"
                    />
                </div>
                <div className="form-group half">
                    <label htmlFor="role">Vai trò</label>
                    <input 
                        type="text"
                        id="role"
                        name="role"
                        value={userData.role || 'Giảng viên'} 
                        readOnly
                        className="input-readonly"
                    />
                </div>
            </div>
            
            <div className="form-actions">
                <button type="submit" className="btn-save" disabled={isSaving}>
                    {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
            </div>
        </form>
    );

    // 6. RENDER FORM ĐỔI MẬT KHẨU
    const renderPasswordForm = () => (
        <div className="password-form-content">
            <h3 className="password-form-title">Đổi mật khẩu</h3>
            <p className="password-form-description">
                Đây là khu vực Đổi mật khẩu. Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.
            </p>
            
            {passwordSuccess && (
                <div className="password-success-message">
                    ✓ {passwordSuccess}
                </div>
            )}
            
            <form onSubmit={handleChangePassword} className="password-form">
                <div className="form-group">
                    <label htmlFor="currentPassword">Mật khẩu hiện tại *</label>
                    <input 
                        type="password"
                        id="currentPassword"
                        name="currentPassword"
                        value={passwordData.currentPassword}
                        onChange={handlePasswordChange}
                        placeholder="Nhập mật khẩu hiện tại"
                        className={passwordErrors.currentPassword ? 'input-error' : ''}
                    />
                    {passwordErrors.currentPassword && (
                        <div className="error-message">{passwordErrors.currentPassword}</div>
                    )}
                </div>
                
                <div className="form-group">
                    <label htmlFor="newPassword">Mật khẩu mới *</label>
                    <input 
                        type="password"
                        id="newPassword"
                        name="newPassword"
                        value={passwordData.newPassword}
                        onChange={handlePasswordChange}
                        placeholder="Nhập mật khẩu mới (ít nhất 6 ký tự)"
                        className={passwordErrors.newPassword ? 'input-error' : ''}
                    />
                    {passwordErrors.newPassword && (
                        <div className="error-message">{passwordErrors.newPassword}</div>
                    )}
                </div>
                
                <div className="form-group">
                    <label htmlFor="confirmPassword">Xác nhận mật khẩu mới *</label>
                    <input 
                        type="password"
                        id="confirmPassword"
                        name="confirmPassword"
                        value={passwordData.confirmPassword}
                        onChange={handlePasswordChange}
                        placeholder="Nhập lại mật khẩu mới"
                        className={passwordErrors.confirmPassword ? 'input-error' : ''}
                    />
                    {passwordErrors.confirmPassword && (
                        <div className="error-message">{passwordErrors.confirmPassword}</div>
                    )}
                </div>
                
                <div className="password-hints">
                    <h4>Yêu cầu mật khẩu:</h4>
                    <ul>
                        <li className={passwordData.newPassword.length >= 6 ? 'valid' : ''}>
                            • Ít nhất 6 ký tự
                        </li>
                        <li className={passwordData.newPassword !== passwordData.currentPassword && passwordData.currentPassword ? 'valid' : ''}>
                            • Khác với mật khẩu hiện tại
                        </li>
                        <li className={passwordData.newPassword === passwordData.confirmPassword && passwordData.newPassword ? 'valid' : ''}>
                            • Mật khẩu xác nhận khớp
                        </li>
                    </ul>
                </div>
                
                <div className="form-actions">
                    <button 
                        type="submit" 
                        className="btn-change-password" 
                        disabled={isSaving}
                    >
                        {isSaving ? 'Đang xử lý...' : 'Đổi mật khẩu'}
                    </button>
                </div>
            </form>
            
            <div className="password-notes">
                <p><strong>Lưu ý bảo mật:</strong></p>
                <ul>
                    <li>• Mật khẩu nên chứa chữ hoa, chữ thường, số và ký tự đặc biệt</li>
                    <li>• Không sử dụng mật khẩu dễ đoán</li>
                    <li>• Đổi mật khẩu định kỳ để đảm bảo an toàn</li>
                    <li>• Sau khi đổi mật khẩu, bạn sẽ cần đăng nhập lại</li>
                </ul>
            </div>
        </div>
    );

    if (loading) {
        return (
            <div className="eduquiz-dashboard">
                <div style={{textAlign: 'center', paddingTop: '100px'}}>
                    <p>Đang tải thông tin...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="eduquiz-dashboard">
            {/* HEADER */}
            <header className="main-header">
                <div className="header-branding">
                    <img src={logo} alt="Logo" className="header-logo" />
                    <span className="user-name-display">{userData.full_name || 'Giảng viên'}</span>
                </div>
                <div className="header-search-box">
                    <input type="text" placeholder="Tìm kiếm..." />
                    <button className="search-icon-btn">🔍</button>
                </div>
                <div className="header-actions">
                    <button className="btn-error">Báo lỗi</button>
                    <img 
                        src={userData.avatar_url || defaultAvatar} 
                        alt="Avatar" 
                        className="header-avatar"
                        onError={(e) => e.target.src = defaultAvatar}
                    />
                </div>
            </header>

            <div className="main-content-area">
                {/* SIDEBAR */}
                <nav className="main-sidebar">
                    {sidebarItems.map((item, index) => (
                        <div key={index} className="sidebar-item-group">
                            <div 
                                className={`sidebar-item ${item.subItems ? 'parent' : ''}`}
                                onClick={() => item.path && navigate(item.path)}
                                style={{cursor: 'pointer'}}
                            >
                                {item.icon} {item.name}
                            </div>
                            {item.subItems && (
                                <div className="submenu">
                                    {item.subItems.map((sub, i) => (
                                        <div
                                            key={i}
                                            className={`sidebar-subitem ${sub.active ? 'active' : ''}`}
                                            onClick={() => sub.path && navigate(sub.path)}
                                            style={{cursor: 'pointer'}}
                                        >
                                            {sub.icon} {sub.name}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>

                {/* MAIN CONTENT */}
                <main className="quiz-management-area" style={{padding: '20px'}}>
                    <h2 className="section-title">Thông tin cá nhân</h2>
                    
                    <div className="profile-content-wrapper">
                        {/* SIDEBAR MENU */}
                        <div className="profile-sidebar-menu">
                            <div 
                                className={`menu-item ${activeTab === 'profile' ? 'active' : ''}`} 
                                onClick={() => setActiveTab('profile')}
                            >
                                <FaUserCircle style={{marginRight: '8px'}} />
                                Thông tin tài khoản
                            </div>
                            <div 
                                className={`menu-item ${activeTab === 'password' ? 'active' : ''}`} 
                                onClick={() => setActiveTab('password')}
                            >
                                <FaLock style={{marginRight: '8px'}} />
                                Đổi mật khẩu
                            </div>
                        </div>
                        
                        {/* MAIN CONTENT */}
                        <div className="profile-main-content">
                            {/* Phần Ảnh đại diện */}
                            {activeTab === 'profile' && (
                                <div className="avatar-section">
                                    <h3>Ảnh đại diện</h3>
                                    <div 
                                        className="avatar-container" 
                                        onClick={() => fileInputRef.current.click()}
                                    >
                                        {(previewUrl || userData.avatar_url) ? (
                                            <img 
                                                src={previewUrl || userData.avatar_url} 
                                                alt="Ảnh đại diện" 
                                                className="profile-avatar" 
                                            />
                                        ) : (
                                            <div className="profile-avatar avatar-placeholder">
                                                <span className="placeholder-icon">👤</span>
                                            </div>
                                        )}
                                        <div className="avatar-overlay">Chọn ảnh</div>
                                    </div>
                                    <button 
                                        type="button" 
                                        className="btn-select-avatar" 
                                        onClick={() => fileInputRef.current.click()}
                                    >
                                        Chọn ảnh mới
                                    </button>
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        onChange={handleFileChange} 
                                        style={{ display: 'none' }} 
                                        accept="image/*"
                                    />
                                    <p className="avatar-note">Hỗ trợ JPG, PNG. Tối đa 5MB</p>
                                </div>
                            )}
                            
                            {/* Form */}
                            <div className="form-section">
                                {activeTab === 'profile' ? renderProfileForm() : renderPasswordForm()}
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default TeacherProfilePage;