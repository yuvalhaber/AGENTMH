import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

const COLORS = ['#e94560', '#f39c12', '#3498db', '#9b59b6', '#2ecc71', '#1abc9c'];

function Participant() {
  const { code: urlCode } = useParams();
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null);
  const [code, setCode] = useState(urlCode || '');
  const [joined, setJoined] = useState(false);
  const [activePoll, setActivePoll] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [participantId] = useState(() =>
    localStorage.getItem('participantId') || `user_${Math.random().toString(36).substr(2, 9)}`
  );

  useEffect(() => {
    localStorage.setItem('participantId', participantId);
  }, [participantId]);

  useEffect(() => {
    // In production, connect to same origin. In dev, connect to port 3001
    const socketUrl = process.env.NODE_ENV === 'production'
      ? window.location.origin
      : window.location.origin.replace(':3000', ':3001');
    const newSocket = io(socketUrl);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to server');
      if (urlCode) {
        joinSession(newSocket, urlCode);
      }
    });

    newSocket.on('poll:active', (poll) => {
      setActivePoll(poll);
      setHasVoted(false);
      setSelectedOption(null);
    });

    newSocket.on('poll:closed', (poll) => {
      setActivePoll(null);
      setHasVoted(false);
      setSelectedOption(null);
    });

    newSocket.on('poll:voteCount', ({ pollId, totalVotes }) => {
      if (activePoll && activePoll.id === pollId) {
        setActivePoll(prev => ({ ...prev, totalVotes }));
      }
    });

    newSocket.on('vote:confirmed', ({ pollId, optionId }) => {
      setHasVoted(true);
    });

    newSocket.on('vote:error', ({ message }) => {
      alert(message);
    });

    newSocket.on('error', ({ message }) => {
      alert(message);
      setJoined(false);
    });

    return () => newSocket.close();
  }, [urlCode]);

  const joinSession = (sock, sessionCode) => {
    sock.emit('participant:join', {
      code: sessionCode.toUpperCase(),
      participantId
    });
    setJoined(true);
    setCode(sessionCode.toUpperCase());
    if (!urlCode) {
      navigate(`/join/${sessionCode.toUpperCase()}`);
    }
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (code.trim() && socket) {
      joinSession(socket, code.trim());
    }
  };

  const handleVote = (optionId) => {
    setSelectedOption(optionId);
    socket.emit('poll:vote', {
      code,
      pollId: activePoll.id,
      optionId,
      participantId
    });
  };

  if (!joined) {
    return (
      <div className="participant-page">
        <form className="join-form" onSubmit={handleJoin}>
          <h2>הצטרף לסקר</h2>
          <input
            type="text"
            className="code-input form-group input"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="הקלד קוד"
            maxLength={6}
            autoFocus
          />
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            הצטרף
          </button>
        </form>
      </div>
    );
  }

  if (hasVoted) {
    return (
      <div className="participant-page">
        <div className="voting-view">
          <div className="vote-confirmed">
            <h2>התשובה נקלטה!</h2>
            <p>תודה על ההשתתפות</p>
            {activePoll && (
              <p style={{ marginTop: '20px', color: 'var(--text-secondary)' }}>
                סה"כ משיבים: {activePoll.totalVotes}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!activePoll) {
    return (
      <div className="participant-page">
        <div className="voting-view">
          <div className="waiting-message">
            <h2>ממתין לשאלה...</h2>
            <p>המציג יפעיל שאלה בקרוב</p>
            <p style={{ marginTop: '20px', fontSize: '0.9rem' }}>קוד: {code}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="participant-page">
      <div className="voting-view">
        <h2>{activePoll.question}</h2>
        <div className="voting-options">
          {activePoll.options.map((option, index) => (
            <button
              key={option.id}
              className={`vote-option ${selectedOption === option.id ? 'selected' : ''}`}
              onClick={() => handleVote(option.id)}
              style={{
                borderColor: selectedOption === option.id ? COLORS[index] : 'transparent'
              }}
            >
              {option.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Participant;
