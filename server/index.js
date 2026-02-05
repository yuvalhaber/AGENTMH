const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// In-memory storage for polls
const polls = new Map();
const sessions = new Map();

// Generate a short code for participants
function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Create a new session
app.post('/api/sessions', (req, res) => {
  const sessionId = uuidv4();
  const code = generateCode();

  sessions.set(code, {
    id: sessionId,
    code,
    createdAt: new Date(),
    currentPollId: null,
    polls: []
  });

  res.json({ sessionId, code });
});

// Get session by code
app.get('/api/sessions/:code', (req, res) => {
  const session = sessions.get(req.params.code.toUpperCase());
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  res.json(session);
});

// Create a poll in a session
app.post('/api/sessions/:code/polls', (req, res) => {
  const session = sessions.get(req.params.code.toUpperCase());
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  const { question, options, type = 'multiple-choice' } = req.body;
  const pollId = uuidv4();

  const poll = {
    id: pollId,
    question,
    type,
    options: options.map((text, index) => ({
      id: index,
      text,
      votes: 0,
      voters: []
    })),
    isActive: false,
    createdAt: new Date(),
    totalVotes: 0
  };

  polls.set(pollId, poll);
  session.polls.push(pollId);

  res.json(poll);
});

// Get poll by ID
app.get('/api/polls/:pollId', (req, res) => {
  const poll = polls.get(req.params.pollId);
  if (!poll) {
    return res.status(404).json({ error: 'Poll not found' });
  }
  res.json(poll);
});

// Serve React app in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));

  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build', 'index.html'));
  });
}

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Presenter joins a session
  socket.on('presenter:join', (code) => {
    const session = sessions.get(code.toUpperCase());
    if (session) {
      socket.join(`presenter:${code}`);
      socket.join(`session:${code}`);
      socket.emit('session:data', session);
      console.log(`Presenter joined session: ${code}`);
    }
  });

  // Participant joins a session
  socket.on('participant:join', ({ code, participantId }) => {
    const session = sessions.get(code.toUpperCase());
    if (session) {
      socket.join(`session:${code}`);
      socket.participantId = participantId || socket.id;
      socket.sessionCode = code.toUpperCase();

      // Send current active poll if exists
      if (session.currentPollId) {
        const poll = polls.get(session.currentPollId);
        if (poll && poll.isActive) {
          socket.emit('poll:active', poll);
        }
      }

      console.log(`Participant ${socket.participantId} joined session: ${code}`);
    } else {
      socket.emit('error', { message: 'Session not found' });
    }
  });

  // Presenter activates a poll
  socket.on('poll:activate', ({ code, pollId }) => {
    const session = sessions.get(code.toUpperCase());
    const poll = polls.get(pollId);

    if (session && poll) {
      // Deactivate previous poll
      if (session.currentPollId) {
        const prevPoll = polls.get(session.currentPollId);
        if (prevPoll) prevPoll.isActive = false;
      }

      session.currentPollId = pollId;
      poll.isActive = true;

      // Reset votes for fresh start
      poll.options.forEach(opt => {
        opt.votes = 0;
        opt.voters = [];
      });
      poll.totalVotes = 0;

      io.to(`session:${code}`).emit('poll:active', poll);
      console.log(`Poll activated: ${poll.question}`);
    }
  });

  // Presenter shows results
  socket.on('poll:showResults', ({ code, pollId }) => {
    const poll = polls.get(pollId);
    if (poll) {
      io.to(`session:${code}`).emit('poll:results', poll);
    }
  });

  // Participant votes
  socket.on('poll:vote', ({ code, pollId, optionId, participantId }) => {
    const poll = polls.get(pollId);

    if (poll && poll.isActive) {
      const voterId = participantId || socket.participantId || socket.id;

      // Check if already voted
      const hasVoted = poll.options.some(opt => opt.voters.includes(voterId));

      if (!hasVoted) {
        const option = poll.options.find(opt => opt.id === optionId);
        if (option) {
          option.votes++;
          option.voters.push(voterId);
          poll.totalVotes++;

          // Broadcast updated results to presenters
          io.to(`presenter:${code}`).emit('poll:updated', poll);
          io.to(`session:${code}`).emit('poll:voteCount', {
            pollId,
            totalVotes: poll.totalVotes
          });

          socket.emit('vote:confirmed', { pollId, optionId });
          console.log(`Vote received for option ${optionId} in poll ${pollId}`);
        }
      } else {
        socket.emit('vote:error', { message: 'Already voted' });
      }
    }
  });

  // Presenter closes poll
  socket.on('poll:close', ({ code, pollId }) => {
    const poll = polls.get(pollId);
    if (poll) {
      poll.isActive = false;
      io.to(`session:${code}`).emit('poll:closed', poll);
    }
  });

  // Create poll via socket
  socket.on('poll:create', ({ code, question, options }) => {
    const session = sessions.get(code.toUpperCase());
    if (session) {
      const pollId = uuidv4();

      const poll = {
        id: pollId,
        question,
        type: 'multiple-choice',
        options: options.map((text, index) => ({
          id: index,
          text,
          votes: 0,
          voters: []
        })),
        isActive: false,
        createdAt: new Date(),
        totalVotes: 0
      };

      polls.set(pollId, poll);
      session.polls.push(pollId);

      socket.emit('poll:created', poll);
      console.log(`Poll created: ${question}`);
    }
  });

  // Get all polls for a session
  socket.on('session:getPolls', (code) => {
    const session = sessions.get(code.toUpperCase());
    if (session) {
      const sessionPolls = session.polls.map(pollId => polls.get(pollId)).filter(Boolean);
      socket.emit('session:polls', sessionPolls);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
