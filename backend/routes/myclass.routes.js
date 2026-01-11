// backend/routes/myclass.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Middleware xác thực
function ensureAuthenticated(req, res, next) {
    if (req.isAuthenticated()) {
        return next();
    }
    res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
}

// GET /api/user/my-classes
router.get('/my-classes', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        
        console.log(`[MY-CLASSES] Fetching classes for user ${userId}`);
        
        // Lấy danh sách lớp học của user
        const [classes] = await db.execute(`
            SELECT 
                uc.id,
                uc.class_id,
                uc.user_id,
                uc.role,
                uc.added_at,
                c.name,
                c.description,
                c.created_at,
                c.updated_at,
                u.full_name as teacher_name
            FROM user_classes uc
            JOIN classes c ON uc.class_id = c.id
            JOIN users u ON c.teacher_id = u.id
            WHERE uc.user_id = ?
            ORDER BY uc.added_at DESC
        `, [userId]);
        
        console.log(`[MY-CLASSES] Found ${classes.length} classes`);
        
        res.json({
            success: true,
            classes: classes
        });
        
    } catch (error) {
        console.error('Lỗi khi lấy danh sách lớp:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Lỗi server khi lấy danh sách lớp học' 
        });
    }
});

// GET /api/user/class/:classId
router.get('/class/:classId', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        const classId = req.params.classId;
        
        // Kiểm tra user có trong lớp không
        const [userClass] = await db.execute(
            'SELECT * FROM user_classes WHERE user_id = ? AND class_id = ?',
            [userId, classId]
        );
        
        if (userClass.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Bạn không có quyền truy cập lớp học này'
            });
        }
        
        // Lấy thông tin lớp
        const [classInfo] = await db.execute(`
            SELECT c.*, u.full_name as teacher_name 
            FROM classes c 
            JOIN users u ON c.teacher_id = u.id 
            WHERE c.id = ?
        `, [classId]);
        
        if (classInfo.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lớp học'
            });
        }
        
        // Lấy danh sách bài tập trong lớp
        const [assignments] = await db.execute(`
            SELECT q.*, a.due_date, a.assigned_at
            FROM assignments a
            JOIN quizzes q ON a.quiz_id = q.id
            WHERE a.class_id = ?
            ORDER BY a.assigned_at DESC
        `, [classId]);
        
        // Lấy danh sách thành viên
        const [members] = await db.execute(`
            SELECT uc.user_id, uc.role, uc.added_at, u.full_name, u.email
            FROM user_classes uc
            JOIN users u ON uc.user_id = u.id
            WHERE uc.class_id = ?
            ORDER BY uc.role DESC, uc.added_at ASC
        `, [classId]);
        
        res.json({
            success: true,
            class: classInfo[0],
            assignments: assignments,
            members: members,
            userRole: userClass[0].role
        });
        
    } catch (error) {
        console.error('Lỗi khi lấy chi tiết lớp:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy thông tin lớp học'
        });
    }
});

module.exports = router;