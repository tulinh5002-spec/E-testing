import React from 'react';
import AnimatedText from './AnimatedText';


function Hero() {
    const animatedPhrases = [
    'tạo nhanh đề thi',
    'tổ chức kì thi',
    'học tập ôn thi',
    'tự động tạo câu hỏi'
  ];
  return (
    <main className="hero">
      <div className="container hero-container">
        
        {/* Cột bên trái: Nội dung Text */}
        <div className="hero-content">
          <span className="hero-tag">#1 Nền tảng thi trắc nghiệm online tốt nhất</span>
          
          <h1 className="hero-heading">
           <p> Có một cách đơn giản hơn để </p>
            <p className= "hero-text"><AnimatedText phrases={animatedPhrases} /> {/* Dùng component AnimatedText */}</p>
            {' '}
            <p>trắc nghiệm online</p>
          </h1>
          
          <p className="hero-description">
            Tạo câu hỏi và đề thi nhanh với những giải pháp thông minh. 
            E-Testing tận dụng sức mạnh công nghệ để nâng cao trình độ 
            học tập của bạn.
          </p>
          
          <div className="hero-social-proof">
            <div className="avatars-placeholder">
              {/* Đây là nơi để hình ảnh các avatar */}
            </div>
            <div className="social-text">
              <p>Hơn <strong>200.000+</strong> Khách hàng đã yêu thích sử dụng</p>
              <div className="rating">
                ⭐️⭐️⭐️⭐️⭐️
              </div>
            </div>
          </div>
          
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg">
              {/* Bạn có thể thêm icon vào đây */}
              Tạo đề thi ngay
            </button>
            <button className="btn btn-secondary btn-lg">
              {/* Bạn có thể thêm icon vào đây */}
              Tìm kiếm đề thi
            </button>
          </div>
        </div>
        
        {/* Cột bên phải: VIDEO YOUTUBE */}
        <div className="hero-image">
          <div className="youtube-video-container"> {/* Bọc iframe để responsive */}
           <iframe width="560" height="315" src="https://www.youtube-nocookie.com/embed/h-AwUKIGKvY?si=kTybteEgRnEMlMJn" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
          </div>
          {/* Bạn có thể giữ lại các badge nếu muốn chúng nằm ngoài video hoặc di chuyển chúng */}
         
           <span className="star-badge">🌟</span>
        </div>
        
      </div>
    </main>
  );
}

export default Hero;