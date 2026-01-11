// src/components/AnimatedText/AnimatedText.js
import React, { useState, useEffect } from 'react';
import '../components/styles/AnimatedText.css'; // Sẽ tạo file CSS này sau

const AnimatedText = ({ phrases }) => {
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(150); // Tốc độ gõ chữ

  useEffect(() => {
    const handleTyping = () => {
      const fullPhrase = phrases[currentPhraseIndex];
      const updatedText = isDeleting
        ? fullPhrase.substring(0, currentText.length - 1)
        : fullPhrase.substring(0, currentText.length + 1);

      setCurrentText(updatedText);

      if (!isDeleting && updatedText === fullPhrase) {
        setTimeout(() => setIsDeleting(true), 1000); // Đợi 1 giây trước khi xóa
        setTypingSpeed(100); // Tốc độ xóa nhanh hơn
      } else if (isDeleting && updatedText === '') {
        setIsDeleting(false);
        setCurrentPhraseIndex((prev) => (prev + 1) % phrases.length);
        setTypingSpeed(150); // Quay lại tốc độ gõ ban đầu
      }
    };

    const timeout = setTimeout(handleTyping, typingSpeed);
    return () => clearTimeout(timeout);
  }, [currentText, isDeleting, typingSpeed, phrases, currentPhraseIndex]);

  return (
    <span className="animated-highlight">
      {currentText}
      <span className="animated-cursor"></span> {/* Con trỏ nhấp nháy */}
    </span>
  );
};

export default AnimatedText;