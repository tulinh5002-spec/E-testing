// Backend: controllers/userController.js (ĐÃ SỬA LOGIC VÀ EXPORT)

// Import kết nối DB
const db = require('../config/db'); 

// ⭐️ Đảm bảo các hàm DB được đặt trong một đối tượng hoặc được export rõ ràng
const User = {
    findByIdAndUpdate: async (id, data) => {
        // ... (Logic cập nhật DB đã sửa ở bước trước)
        const fields = Object.keys(data).map(key => `${key} = ?`).join(', ');
        const values = Object.values(data);
        values.push(id); 

        const sql = `UPDATE users SET ${fields} WHERE id = ?`;
        
        try {
            const [result] = await db.execute(sql, values); 
            
            if (result.affectedRows === 0) {
                throw new Error(`User with ID ${id} not found.`);
            }

            return { id: id, ...data }; 
            
        } catch (error) {
            console.error("Lỗi thực thi SQL khi cập nhật User:", error);
            throw error; 
        }
    }
};


/**
 * ⭐️ Hàm này được export và phải là một hàm (exports.functionName = async (req, res) => ...)
 */
exports.updateUserProfile = async (req, res) => {
    // req.user.id được đảm bảo tồn tại bởi authMiddleware
    const userId = req.user.id; 
    const { full_name, phone, gender, dob } = req.body; 

    // Xử lý File Avatar
    let new_avatar_url = null; 
    if (req.file) {
        new_avatar_url = `/uploads/avatars/${req.file.filename}`; 
    } 

    if (!full_name) {
        return res.status(400).json({ message: 'Họ tên không được để trống.' });
    }

    try {
        const updateData = {};
        
        // Luôn cập nhật full_name
        if (full_name) updateData.full_name = full_name;

        // Cho phép lưu NULL cho các trường tùy chọn nếu chúng được gửi đi
        if (phone !== undefined) updateData.phone = phone || null; 
        if (gender !== undefined) updateData.gender = gender || null; 
        if (dob !== undefined) updateData.dob = dob || null;
        
        if (new_avatar_url) {
            updateData.avatar_url = new_avatar_url;
        }
        
        if (Object.keys(updateData).length === 0) {
            return res.status(200).json({ 
                message: 'Không có thông tin nào được cập nhật.', 
                user: { id: userId, full_name: full_name }
            });
        }
        
        // Gọi hàm DB đã sửa
        const updatedUser = await User.findByIdAndUpdate(userId, updateData);
        
        return res.status(200).json({ 
            message: 'Cập nhật profile thành công!', 
            user: updatedUser,
            new_avatar_url: updatedUser.avatar_url 
        });

    } catch (error) {
        console.error("Lỗi DB khi cập nhật profile:", error);
        return res.status(500).json({ 
            message: 'Lỗi server khi cập nhật dữ liệu.', 
            error: error.message 
        });
    }
};