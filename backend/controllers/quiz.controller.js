// backend/controllers/quiz.controller.js

const db = require('../config/db'); 

/**
 * Lấy chi tiết đề thi và danh sách câu hỏi để bắt đầu làm bài.
 * Endpoint: GET /api/quizzes/:id/take
 */
exports.getQuizForTake = async (req, res) => {
    const quizId = req.params.id;

    if (!quizId) {
        return res.status(400).json({ status: "error", message: "ID đề thi không hợp lệ." });
    }

    try {
        // 1. Lấy thông tin cơ bản của đề thi
        const [quizRows] = await db.query('SELECT id, title, questions_count, duration_minutes FROM quizzes WHERE id = ?', [quizId]);
        
        if (quizRows.length === 0) {
            return res.status(404).json({ status: "error", message: "Không tìm thấy đề thi." });
        }

        const quizData = quizRows[0];

        // 2. Lấy danh sách câu hỏi
        const [questionRows] = await db.query(
            // ⭐️ FIX: Sử dụng cột 'content' và Dùng ALIAS cho question_type AS type
            'SELECT id, content, question_type AS type FROM questions WHERE quiz_id = ? ORDER BY id', 
            [quizId]
        );
        
        const questionIds = questionRows.map(q => q.id);

        if (questionIds.length === 0) {
             return res.status(200).json({
                status: "success",
                message: "Tải đề thi thành công. (Không có câu hỏi)",
                data: { quiz: quizData, questions: [] }
             });
        }
        
        // 3. Lấy TẤT CẢ tùy chọn/đáp án
        const placeholders = questionIds.map(() => '?').join(', ');
        
        // ⭐️ FIX CUỐI CÙNG: THAY TÊN BẢNG TỪ 'question_options' thành 'answers'
        const [optionRows] = await db.query(
            `SELECT id, content, is_correct, question_id FROM answers WHERE question_id IN (${placeholders}) ORDER BY question_id, id`, 
            questionIds 
        );

        // 4. Gộp options vào từng câu hỏi
        const questions = questionRows.map(question => ({
            ...question,
            options: optionRows.filter(opt => opt.question_id === question.id).map(opt => {
                // LOẠI BỎ cột is_correct khỏi JSON trả về cho frontend
                const { is_correct, ...rest } = opt;
                return rest;
            })
        }));


        res.status(200).json({
            status: "success",
            message: "Tải đề thi thành công.",
            data: {
                quiz: quizData,
                questions: questions
            }
        });

    } catch (error) {
        // Log chi tiết lỗi SQL/DB ra console
        console.error(`[QuizController] Lỗi khi tải đề thi ID ${quizId} để làm bài:`, error);
        res.status(500).json({ 
            status: "error", 
            message: "Lỗi Server nội bộ khi tải đề thi. Vui lòng kiểm tra log trên Server để xem chi tiết lỗi truy vấn database." 
        });
    }
};

// --------------------------------------------------------------------------------
// ⭐️ HÀM MỚI: LẤY DANH SÁCH ĐỀ THI ĐÃ THAM GIA (THƯ VIỆN CỦA TÔI)
// --------------------------------------------------------------------------------
exports.getUserQuizzes = async (req, res) => {
    // ⭐️ Giả định ID người dùng là 1. Cần thay thế bằng ID thật của người dùng sau khi có Auth
    const userId = 1; 

    try {
        // Truy vấn JOIN: Lấy thông tin quiz và submission gần nhất của user
        const sql = `
            SELECT 
                q.id, 
                q.title, 
                q.questions_count AS questions, 
                q.duration_minutes AS duration, 
                s.class_name, 
                s.id AS resultId,
                s.status
            FROM 
                quizzes q
            JOIN 
                submissions s ON q.id = s.quiz_id
            WHERE 
                s.user_id = ?
            ORDER BY 
                s.updated_at DESC
        `;
        
        const [rows] = await db.query(sql, [userId]);

        // Ánh xạ lại tên cột và định dạng duration
        const quizzes = rows.map(row => ({
            id: row.id,
            title: row.title,
            class_name: row.class_name || 'Tổng hợp', // Đặt giá trị mặc định
            questions: row.questions,
            duration: `${row.duration} phút`, // Thêm ' phút'
            status: row.status,
            resultId: row.resultId,
        }));
        
        res.status(200).json({ 
            status: "success", 
            message: "Tải danh sách đề thi của tôi thành công.",
            data: quizzes
        });

    } catch (error) {
        console.error("[QuizController] Lỗi khi tải danh sách đề thi của tôi:", error);
        res.status(500).json({ 
            status: "error", 
            message: "Lỗi Server nội bộ khi tải thư viện đề thi." 
        });
    }
};

/**
 * Hàm lấy danh sách đề thi Khám phá (Discovery) - Giữ nguyên
 */
exports.getDiscoveryQuizzes = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, title, questions_count, duration_minutes, created_at FROM quizzes WHERE is_public = 1');
        res.status(200).json({ status: "success", data: rows });
    } catch (error) {
        console.error("[QuizController] Lỗi khi tải đề thi khám phá:", error);
        res.status(500).json({ status: "error", message: "Lỗi Server nội bộ khi tải đề thi khám phá." });
    }
};