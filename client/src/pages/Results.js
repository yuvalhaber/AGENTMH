import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import DonutChart from '../components/DonutChart';

const COLORS = ['#e94560', '#f39c12', '#3498db', '#9b59b6', '#2ecc71', '#1abc9c'];

function Results() {
  const { code } = useParams();
  const [activePoll, setActivePoll] = useState(null);

  useEffect(() => {
    // In production, connect to same origin. In dev, connect to port 3001
    const socketUrl = process.env.NODE_ENV === 'production'
      ? window.location.origin
      : window.location.origin.replace(':3000', ':3001');
    const socket = io(socketUrl);

    socket.on('connect', () => {
      socket.emit('presenter:join', code);
    });

    socket.on('poll:active', (poll) => {
      setActivePoll(poll);
    });

    socket.on('poll:updated', (poll) => {
      setActivePoll(poll);
    });

    socket.on('poll:closed', () => {
      // Keep showing results even when closed
    });

    return () => socket.close();
  }, [code]);

  if (!activePoll) {
    return (
      <div className="participant-page">
        <div className="voting-view">
          <div className="waiting-message">
            <h2>ממתין לתוצאות...</h2>
            <p>קוד: {code}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="presenter-page container">
      <div className="main-display" style={{ maxWidth: '1000px', margin: '0 auto' }}>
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
        </div>
      </div>
    </div>
  );
}

export default Results;
