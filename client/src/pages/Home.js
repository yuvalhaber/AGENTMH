import React from 'react';
import { useNavigate } from 'react-router-dom';

function Home() {
  const navigate = useNavigate();

  const handleCreateSession = async () => {
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      navigate(`/presenter/${data.code}`);
    } catch (error) {
      console.error('Error creating session:', error);
    }
  };

  return (
    <div className="home-page">
      <h1>סקרים בזמן אמת</h1>
      <p className="subtitle">צור סקרים אינטראקטיביים וקבל תשובות בזמן אמת</p>

      <div className="home-buttons">
        <button className="btn btn-primary" onClick={handleCreateSession}>
          צור סקר חדש
        </button>
        <button className="btn btn-secondary" onClick={() => navigate('/join')}>
          הצטרף לסקר
        </button>
      </div>
    </div>
  );
}

export default Home;
