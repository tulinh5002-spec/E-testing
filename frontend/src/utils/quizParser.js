// src/utils/quizParser.js

export const parseQuizText = (text) => {
    if (!text) return [];

    // 1. Tách các phần (Section) dựa vào dấu nháy đơn ' ở đầu dòng
    // Regex này tìm dòng bắt đầu bằng ' (Ví dụ: 'Phần 1)
    const sections = text.split(/^'/m); 
    
    let allQuestions = [];
    let questionCounter = 1;

    sections.forEach(section => {
        if (!section.trim()) return;

        // Tách dòng đầu tiên làm tiêu đề phần (nếu có)
        const lines = section.trim().split('\n');
        let sectionTitle = lines[0].trim(); // Ví dụ: Phần 1
        
        // Nếu dòng đầu không phải là tên phần (do split), ta gộp lại xử lý
        let contentToParse = section;
        
        // 2. Tách các câu hỏi dựa vào 1 dòng trống trở lên
        // Regex: \n\s*\n nghĩa là 2 dấu xuống dòng liên tiếp
        const rawQuestions = contentToParse.split(/\n\s*\n/).filter(q => q.trim() !== '');

        rawQuestions.forEach(qBlock => {
            // Bỏ qua nếu dòng đó chỉ là tiêu đề phần
            if (qBlock.trim() === sectionTitle) return;

            const qLines = qBlock.trim().split('\n');
            if (qLines.length < 2) return; // Không đủ dữ liệu (phải có câu hỏi + đáp án)

            const questionObj = {
                id: questionCounter++,
                section: sectionTitle.includes('Phần') ? sectionTitle : '', // Lưu tên phần
                content: '',
                answers: [],
                type: 'single' // Mặc định là 1 đáp án
            };

            // Dòng đầu tiên của block là nội dung câu hỏi
            // Xử lý <br /> thành xuống dòng HTML
            questionObj.content = qLines[0].replace(/<br\s*\/?>/gi, '<br/>');

            // Các dòng tiếp theo là đáp án
            let correctCount = 0;
            for (let i = 1; i < qLines.length; i++) {
                let line = qLines[i].trim();
                if (!line) continue;

                // Kiểm tra đáp án đúng (có dấu * ở đầu)
                let isCorrect = false;
                if (line.startsWith('*')) {
                    isCorrect = true;
                    line = line.substring(1).trim(); // Xóa dấu * đi
                }

                // Xóa các ký tự A. B. C. D. ở đầu nếu có (để hiển thị cho đẹp)
                const cleanContent = line.replace(/^[A-D]\.\s*/i, '');

                questionObj.answers.push({
                    id: i,
                    rawLabel: String.fromCharCode(64 + i), // A, B, C... (Tự sinh)
                    content: cleanContent,
                    isCorrect: isCorrect
                });

                if (isCorrect) correctCount++;
            }

            // Xác định loại câu hỏi
            if (correctCount > 1) questionObj.type = 'multiple';

            allQuestions.push(questionObj);
        });
    });

    return allQuestions;
};