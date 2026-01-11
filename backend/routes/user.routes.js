// backend/routes/user.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const upload = require('../config/multerConfig'); // ⭐️ B1: IMPORT MULTER
const fs = require('fs/promises');
const path = require('path');

// Middleware bảo vệ route
function ensureAuthenticated(req, res, next) {
    if (req.isAuthenticated()) {
        return next();
    }
    res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
}

// 🎯 ROUTE CẬP NHẬT THÔNG TIN NGƯỜI DÙNG VÀ ẢNH ĐẠI DIỆN
// POST /api/user/profile/update
router.post(
    '/profile/update', 
    ensureAuthenticated, 
    // ⭐️ B2: SỬ DỤNG MULTER ĐỂ XỬ LÝ FormData và FILE. 
    // 'avatar' phải khớp với key dùng trong FormData của frontend (UserProfilePage.js:94)
    upload.single('avatar'), 
    async (req, res) => {
        const userId = req.user.id;
        const { full_name, phone, gender, dob } = req.body;
        // Đường dẫn tương đối của file đã upload
        const newAvatarPath = req.file ? `/uploads/avatars/${req.file.filename}` : null;
        
        let updateSql = 'UPDATE users SET full_name = ?, phone = ?, gender = ?, dob = ?';
        let params = [full_name || null, phone || null, gender || null, dob || null];
        
        // ⭐️ B3: LOGIC CẬP NHẬT ẢNH MỚI
        if (newAvatarPath) {
            updateSql += ', avatar_url = ?';
            params.push(newAvatarPath);
            
            // Xóa ảnh cũ nếu tồn tại
            if (req.user.avatar_url) {
                const oldAvatarPath = path.join(__dirname, '..', req.user.avatar_url);
                try {
                    // Kiểm tra xem file có tồn tại không trước khi xóa
                    await fs.access(oldAvatarPath);
                    await fs.unlink(oldAvatarPath);
                    console.log(`Đã xóa ảnh cũ: ${req.user.avatar_url}`);
                } catch (error) {
                    if (error.code !== 'ENOENT') { // Bỏ qua lỗi File Not Found
                        console.error("Lỗi khi xóa ảnh cũ:", error.message);
                    }
                }
            }
        }

        updateSql += ' WHERE id = ?';
        params.push(userId);

        try {
            const [result] = await db.execute(updateSql, params);

            if (result.affectedRows > 0) {
                // Trả về URL ảnh mới để frontend cập nhật
                return res.json({ 
                    success: true, 
                    message: 'Cập nhật hồ sơ thành công.',
                    new_avatar_url: newAvatarPath || req.user.avatar_url // Trả về ảnh mới hoặc ảnh cũ
                });
            } else {
                 return res.status(400).json({ success: false, message: 'Không tìm thấy người dùng hoặc không có thay đổi nào được thực hiện.' });
            }
            
        } catch (error) {
            console.error("LỖI DB KHI CẬP NHẬT HỒ SƠ:", error);
            // Xóa file đã upload nếu DB update thất bại
            if (req.file) {
                 await fs.unlink(req.file.path);
            }
            return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi cập nhật dữ liệu.' });
        }
    }
);

module.exports = router;