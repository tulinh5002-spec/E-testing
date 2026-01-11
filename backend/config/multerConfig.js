// backend/config/multerConfig.js

const multer = require('multer');
const path = require('path');

// Cấu hình nơi lưu trữ file
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // ⭐️ Đảm bảo thư mục 'uploads/avatars' TỒN TẠI trên server backend
        cb(null, 'uploads/avatars/'); 
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        // Lấy ID người dùng thực tế (đã được đảm bảo tồn tại bởi ensureAuthenticated)
        const userId = req.user ? req.user.id : `guest-${Date.now()}`; 
        cb(null, `${userId}-${Date.now()}${ext}`);
    }
});

const upload = multer({ storage: storage });

module.exports = upload;