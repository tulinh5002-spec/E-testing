// backend/routes/discovery.js

const express = require('express');
const router = express.Router();
// Đảm bảo đường dẫn import db là chính xác (../config/db)
const db = require('../config/db'); 

// Endpoint: GET /api/discovery/discovery
router.get('/discovery', async (req, res) => {
    const searchTerm = req.query.search || '';
    
    // 🟢 SỬ DỤNG TÊN CỘT CHÍNH XÁC TỪ CẤU TRÚC BẢNG:
    // id, title, questions_count, duration_minutes, class_name, created_at
    const sqlQuery = `
        SELECT 
            id, 
            title, 
            questions_count as questions, -- Tên cột chính xác: questions_count
            duration_minutes as duration, 
            class_name
        FROM quizzes 
        WHERE is_public = 1 AND title LIKE ?
        ORDER BY created_at DESC -- Tên cột chính xác: created_at để sắp xếp
    `;
    
    // Chuẩn bị tham số truy vấn
    const params = [`%${searchTerm}%`];

    try {
        // Sử dụng execute cho tham số an toàn hơn
        const [results] = await db.execute(sqlQuery, params);
        
        // Trả kết quả về frontend
        res.status(200).json({
            status: 'success',
            data: results
        });
        
    } catch (error) {
        console.error('❌ LỖI KHI TRUY VẤN ĐỀ THI (DISCOVERY):', error);
        // Trả lỗi 500 nếu có lỗi SQL
        res.status(500).json({ 
            status: 'error', 
            message: 'Lỗi máy chủ khi tải đề thi khám phá. Vui lòng kiểm tra log backend.' 
        });
    }
});

module.exports = router;