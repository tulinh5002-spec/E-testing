// frontend/src/hooks/useProctoring.js
import { useEffect, useRef } from 'react';
import { sendProctorEvent, uploadProctorSnapshot } from '../api';

const useProctoring = ({ enabled, quizId, videoRef, timeLeft, onForceSubmit }) => {
    const streamRef = useRef(null);
    const canvasRef = useRef(document.createElement('canvas'));
    const violations = useRef(0);

    // =========================
    // 1. BẬT WEBCAM + FULLSCREEN
    // =========================
    useEffect(() => {
        if (!enabled) return;

        const startWebcam = async () => {
            try {
                console.log('📸 [PROCTOR] Request camera permission');

                // Fullscreen (không bắt buộc)
                if (document.documentElement.requestFullscreen) {
                    document.documentElement.requestFullscreen().catch(() => {});
                }

                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user', width: 320, height: 240 },
                    audio: false
                });

                streamRef.current = stream;

                if (videoRef?.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play();
                    console.log('✅ [PROCTOR] Webcam started');
                }
            } catch (err) {
                console.error('❌ [PROCTOR] Cannot access webcam:', err);
                alert('Không thể truy cập webcam. Vui lòng cấp quyền camera.');
                onForceSubmit();
            }
        };

        startWebcam();

        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(t => t.stop());
                console.log('🛑 [PROCTOR] Webcam stopped');
            }
            if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            }
        };
    }, [enabled]);

    // =========================
    // 2. CHỤP ẢNH ĐỊNH KỲ (30s)
    // =========================
    useEffect(() => {
        if (!enabled) return;

        const interval = setInterval(() => {
            if (!videoRef.current || !streamRef.current) return;

            const video = videoRef.current;
            const canvas = canvasRef.current;

            if (video.readyState !== 4) return;

            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0);

            canvas.toBlob(blob => {
                if (!blob) return;

                const fd = new FormData();
                fd.append('image', blob, `proctor_${quizId}_${Date.now()}.jpg`);
                fd.append('quizId', quizId);
                fd.append('timeLeft', timeLeft || 0);

                uploadProctorSnapshot(fd).catch(() => {});
            }, 'image/jpeg', 0.6);
        }, 30000);

        return () => clearInterval(interval);
    }, [enabled, quizId, timeLeft]);

    // =========================
    // 3. PHÁT HIỆN CHUYỂN TAB
    // =========================
    useEffect(() => {
        if (!enabled || timeLeft <= 0) return;


        const handleViolation = () => {
            violations.current += 1;

            alert(`⚠️ Cảnh báo chuyển tab (${violations.current}/3)`);

            sendProctorEvent({
                quizId,
                type: 'TAB_SWITCH',
                timeLeft,
                violationCount: violations.current
            }).catch(() => {});

            if (violations.current >= 3) {
                alert('Bạn vi phạm quá số lần cho phép. Hệ thống sẽ nộp bài.');
                onForceSubmit();
            }
        };

        const onVisibilityChange = () => {
            if (document.hidden) handleViolation();
        };

        document.addEventListener('visibilitychange', onVisibilityChange);
        return () =>
            document.removeEventListener('visibilitychange', onVisibilityChange);
    }, [enabled, quizId, timeLeft, onForceSubmit]);
};

export default useProctoring;
