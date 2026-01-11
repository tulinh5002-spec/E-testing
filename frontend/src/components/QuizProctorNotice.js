import React from 'react';
import '../styles/QuizProctorNotice.css';

const QuizProctorNotice = ({ quiz, onAccept, onCancel }) => {
    return (
        <div className="proctor-notice">
            <h2>⚠️ Bài thi có giám sát</h2>
            <p>
                Bài thi <b>{quiz.title}</b> được giám sát bằng webcam.
            </p>
            <ul>
                <li>Webcam sẽ được bật trong suốt quá trình làm bài</li>
                <li>Hệ thống ghi nhận hành vi chuyển tab</li>
                <li>Bắt buộc làm bài ở chế độ toàn màn hình</li>
            </ul>

            <div className="actions">
                <button onClick={onAccept} className="btn-submit">
                    Tôi đã hiểu và đồng ý
                </button>
                <button onClick={onCancel} className="btn-cancel">
                    Hủy
                </button>
            </div>
        </div>
    );
};

export default QuizProctorNotice;
