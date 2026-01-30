import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Presenter from './pages/Presenter';
import Participant from './pages/Participant';
import Results from './pages/Results';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/presenter" element={<Presenter />} />
          <Route path="/presenter/:code" element={<Presenter />} />
          <Route path="/join" element={<Participant />} />
          <Route path="/join/:code" element={<Participant />} />
          <Route path="/results/:code" element={<Results />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
