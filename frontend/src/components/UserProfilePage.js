// frontend/src/components/UserProfilePage.js (ĐÃ CẬP NHẬT VỚI CHỨC NĂNG ĐỔI MẬT KHẨU)

import React, { useState, useEffect, useRef } from 'react'; 
import { useNavigate } from 'react-router-dom';
import '../styles/UserProfile.css'; 
import { getMe, updateProfileWithImage, updatePassword } from '../api'; 
import DashboardLayout from './DashboardLayout';

const UserProfilePage = () => {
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
                    gender: fetchedData.user.gender || 'Nữ',
                    dob: fetchedData.user.dob ? fetchedData.user.dob.substring(0, 10) : '', 
                    avatar_url: fetchedData.user.avatar_url ? `http://localhost:8081${fetchedData.user.avatar_url}` : null,
                    role: fetchedData.user.role || 'Người dùng',
                });

            } catch (error) {
                console.error("Lỗi khi tải thông tin người dùng:", error);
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
        // Xóa lỗi khi người dùng bắt đầu nhập
        setPasswordErrors(prev => ({ ...prev, [name]: '' }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Kiểm tra kích thước file (tối đa 5MB)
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
    
    // 3. LƯU THÔNG TIN HỒ SƠ (GỬI FormData)
    const handleSave = async (e) => {
        e.preventDefault();
        setIsSaving(true);

        const formData = new FormData();
        
        // Không gửi email vì nó là readOnly
        formData.append('full_name', userData.full_name || '');
        formData.append('phone', userData.phone || '');
        formData.append('gender', userData.gender || ''); 
        formData.append('dob', userData.dob || '');       

        // Gửi file với key là 'avatar'
        if (userData.avatar_file) {
            formData.append('avatar', userData.avatar_file); 
        }

        try {
            const response = await updateProfileWithImage(formData);
            
            // Cập nhật URL ảnh mới sau khi lưu thành công
            let newAvatarUrl = response.new_avatar_url ? `http://localhost:8081${response.new_avatar_url}` : userData.avatar_url;
            
            setUserData(prev => ({ 
                ...prev, 
                avatar_url: newAvatarUrl, 
                avatar_file: null
            }));
            
            setPreviewUrl(null); 
            alert('Thông tin và ảnh đã được lưu thành công!');

        } catch (error) {
            console.error("Lưu thất bại:", error.response ? error.response.data : error.message);
            alert('Lưu thất bại: ' + (error.response?.data?.message || error.message || 'Lỗi kết nối'));
        } finally {
            setIsSaving(false);
        }
    };
    
    // 4. XỬ LÝ ĐỔI MẬT KHẨU
    const handleChangePassword = async (e) => {
        e.preventDefault();
        setPasswordErrors({});
        setPasswordSuccess('');

        // Validate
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
            const response = await updatePassword({
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            });
            
            setPasswordSuccess('Đổi mật khẩu thành công!');
            
            // Reset form
            setPasswordData({
                currentPassword: '',
                newPassword: '',
                confirmPassword: ''
            });
            
            // Tự động xóa thông báo sau 5 giây
            setTimeout(() => {
                setPasswordSuccess('');
            }, 5000);
            
        } catch (error) {
            const errorMessage = error.response?.data?.message || 'Có lỗi xảy ra khi đổi mật khẩu';
            
            if (error.response?.status === 401) {
                setPasswordErrors({ currentPassword: 'Mật khẩu hiện tại không đúng' });
            } else {
                alert(errorMessage);
            }
        } finally {
            setIsSaving(false);
        }
    };
    
    // 5. RENDER FORM HỒ SƠ CÁ NHÂN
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
                    <label htmlFor="full_name">Họ tên *</label>
                    <input 
                        type="text" 
                        id="full_name" 
                        name="full_name" 
                        value={userData.full_name || ''} 
                        onChange={handleChange} 
                    />
                </div>
                <div className="form-group half">
                    <label htmlFor="gender">Giới tính *</label>
                    <select 
                        id="gender" 
                        name="gender" 
                        value={userData.gender || 'Nữ'} 
                        onChange={handleChange}
                    >
                        <option value="Nữ">Nữ</option>
                        <option value="Nam">Nam</option>
                        <option value="Khác">Khác</option>
                    </select>
                </div>
            </div>

            <div className="form-row">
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
                <div className="form-group half">
                    <label htmlFor="role">Vai trò</label>
                    <input 
                        type="text"
                        id="role"
                        name="role"
                        value={userData.role || 'Người dùng'} 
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
                Đây là khu vực Đổi mật khẩu. Vui lòng nhập mật khẩu hiện tại và mật khẩu mới của bạn.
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
                <p><strong>Lưu ý:</strong></p>
                <ul>
                    <li>• Mật khẩu nên chứa chữ hoa, chữ thường, số và ký tự đặc biệt</li>
                    <li>• Không sử dụng mật khẩu dễ đoán như "123456", "password"</li>
                    <li>• Sau khi đổi mật khẩu, bạn sẽ cần đăng nhập lại trên các thiết bị khác</li>
                    <li>• <a href="/forgot-password" className="forgot-password-link">Quên mật khẩu?</a></li>
                </ul>
            </div>
        </div>
    );

    if (loading) {
        return (
            <div style={{textAlign: 'center', paddingTop: '100px'}}>
                <p>Đang tải thông tin cá nhân...</p>
            </div>
        );
    }

    return (
        <DashboardLayout>
            <h2 className="section-title">Cài đặt tài khoản</h2>
            
            <div className="profile-content-wrapper">
                
                <div className="profile-sidebar-menu">
                    <div 
                        className={`menu-item ${activeTab === 'profile' ? 'active' : ''}`} 
                        onClick={() => setActiveTab('profile')}
                    >
                        Thông tin tài khoản
                    </div>
                    <div 
                        className={`menu-item ${activeTab === 'password' ? 'active' : ''}`} 
                        onClick={() => setActiveTab('password')}
                    >
                        Đổi mật khẩu
                    </div>
                </div>
                
                <div className="profile-main-content">
                    
                    {/* Phần Ảnh đại diện và Upload - Chỉ hiển thị khi ở tab Profile */}
                    {activeTab === 'profile' && (
                        <div className="avatar-section">
                            <h3>Ảnh đại diện</h3>
                            <div className="avatar-container" onClick={() => fileInputRef.current.click()}>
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
                    
                    {/* Phần Form */}
                    <div className="form-section">
                        {activeTab === 'profile' ? renderProfileForm() : renderPasswordForm()}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default UserProfilePage;