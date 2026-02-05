import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { QRCodeSVG } from 'qrcode.react';
import DonutChart from '../components/DonutChart';

const COLORS = ['#e94560', '#f39c12', '#3498db', '#9b59b6', '#2ecc71', '#1abc9c'];

function Presenter() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null);
  const [sessionCode, setSessionCode] = useState(code || '');
  const [polls, setPolls] = useState([]);
  const [activePoll, setActivePoll] = useState(null);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);

  const initSocket = useCallback(() => {
    // In production, connect to same origin. In dev, connect to port 3001
    const socketUrl = process.env.NODE_ENV === 'production'
      ? window.location.origin
      : window.location.origin.replace(':3000', ':3001');
    const newSocket = io(socketUrl);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to server');
      if (sessionCode) {
        newSocket.emit('presenter:join', sessionCode);
      }
    });

    newSocket.on('session:data', (session) => {
      console.log('Session data:', session);
    });

    newSocket.on('session:polls', (pollsList) => {
      setPolls(pollsList);
    });

    newSocket.on('poll:created', (poll) => {
      setPolls(prev => [...prev, poll]);
      setQuestion('');
      setOptions(['', '']);
    });

    newSocket.on('poll:updated', (poll) => {
      setActivePoll(poll);
      setPolls(prev => prev.map(p => p.id === poll.id ? poll : p));
    });

    newSocket.on('poll:active', (poll) => {
      setActivePoll(poll);
    });

    return newSocket;
  }, [sessionCode]);

  useEffect(() => {
    if (!code) {
      // Create new session
      fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
        .then(res => res.json())
        .then(data => {
          setSessionCode(data.code);
          navigate(`/presenter/${data.code}`, { replace: true });
        });
    } else {
      setSessionCode(code);
    }
  }, [code, navigate]);

  useEffect(() => {
    if (sessionCode) {
      const newSocket = initSocket();
      newSocket.emit('session:getPolls', sessionCode);
      return () => newSocket.close();
    }
  }, [sessionCode, initSocket]);

  const handleAddOption = () => {
    if (options.length < 6) {
      setOptions([...options, '']);
    }
  };

  const handleRemoveOption = (index) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleCreatePoll = (e) => {
    e.preventDefault();
    if (question.trim() && options.every(opt => opt.trim())) {
      socket.emit('poll:create', {
        code: sessionCode,
        question: question.trim(),
        options: options.map(opt => opt.trim())
      });
    }
  };

  const handleActivatePoll = (poll) => {
    socket.emit('poll:activate', { code: sessionCode, pollId: poll.id });
  };

  const handleClosePoll = () => {
    if (activePoll) {
      socket.emit('poll:close', { code: sessionCode, pollId: activePoll.id });
    }
  };

  const joinUrl = `${window.location.origin}/join/${sessionCode}`;

  return (
    <div className="presenter-page container">
      <header className="presenter-header">
        <div className="session-info">
          <div className="session-code">{sessionCode}</div>
          <div className="join-url">
            <span>קישור להצטרפות: </span>
            <a href={joinUrl} target="_blank" rel="noopener noreferrer">
              {joinUrl}
            </a>
          </div>
        </div>
        <div className="qr-section">
          <div className="qr-code">
            <QRCodeSVG value={joinUrl} size={100} />
          </div>
          <span>סרוק להצטרפות</span>
        </div>
      </header>

      <div className="presenter-content">
        <aside className="sidebar">
          <h3>צור שאלה חדשה</h3>
          <form className="create-poll-form" onSubmit={handleCreatePoll}>
            <div className="form-group">
              <label>השאלה</label>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="הקלד את השאלה שלך..."
                rows={3}
              />
            </div>

            <div className="form-group">
              <label>אפשרויות תשובה</label>
              <div className="options-list">
                {options.map((option, index) => (
                  <div key={index} className="option-input-row">
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      placeholder={`אפשרות ${index + 1}`}
                      style={{ borderColor: COLORS[index] }}
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        className="btn-remove"
                        onClick={() => handleRemoveOption(index)}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {options.length < 6 && (
                <button type="button" className="btn-add-option" onClick={handleAddOption}>
                  + הוסף אפשרות
                </button>
              )}
            </div>

            <button type="submit" className="btn btn-primary">
              צור שאלה
            </button>
          </form>

          {polls.length > 0 && (
            <div className="polls-list">
              <h3>השאלות שלך</h3>
              {polls.map((poll) => (
                <div
                  key={poll.id}
                  className={`poll-item ${activePoll?.id === poll.id ? 'active' : ''}`}
                  onClick={() => handleActivatePoll(poll)}
                >
                  <h4>{poll.question}</h4>
                  <span>{poll.options.length} אפשרויות • {poll.totalVotes} תשובות</span>
                </div>
              ))}
            </div>
          )}
        </aside>

        <main className="main-display">
          {activePoll ? (
            <div className="poll-display">
              <h2>{activePoll.question}</h2>
              <p className="total-responses">n = {activePoll.totalVotes} משיבים</p>

              <div className="results-container">
                <div className="results-bars">
                  {activePoll.options.map((option, index) => {
                    const percentage = activePoll.totalVotes > 0
                      ? Math.round((option.votes / activePoll.totalVotes) * 100)
                      : 0;

                    return (
                      <div key={option.id} className="result-row">
                        <span className="result-percentage">{percentage}%</span>
                        <div className="result-bar-container">
                          <div className="result-bar-wrapper">
                            <div
                              className="result-bar"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor: COLORS[index]
                              }}
                            />
                          </div>
                          <div className="result-info">
                            <div className="result-text">{option.text}</div>
                            <div className="result-count">{option.votes} תשובות</div>
                          </div>
                          <div
                            className="result-dot"
                            style={{ backgroundColor: COLORS[index] }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <DonutChart
                  data={activePoll.options.map((opt, i) => ({
                    value: opt.votes,
                    color: COLORS[i]
                  }))}
                  total={activePoll.totalVotes}
                />
              </div>

              <div className="summary-table">
                <h3>טבלת סיכום</h3>
                <table>
                  <thead>
                    <tr>
                      <th>אחוז</th>
                      <th>מספר משיבים</th>
                      <th>תשובה</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activePoll.options.map((option, index) => {
                      const percentage = activePoll.totalVotes > 0
                        ? Math.round((option.votes / activePoll.totalVotes) * 100)
                        : 0;
                      return (
                        <tr key={option.id}>
                          <td style={{ color: COLORS[index] }}>{percentage}%</td>
                          <td>{option.votes}</td>
                          <td>{option.text}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="poll-controls">
                <button className="btn btn-secondary btn-small" onClick={handleClosePoll}>
                  סגור הצבעה
                </button>
              </div>
            </div>
          ) : (
            <div className="no-poll-message">
              <h2>לא נבחרה שאלה</h2>
              <p>צור שאלה חדשה או בחר שאלה קיימת מהרשימה</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default Presenter;
