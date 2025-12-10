import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AppProvider } from './contexts/AppContext';
import Home from './pages/Home';
import Protocols from './pages/Protocols';
import Testing from './pages/Testing';
import Reports from './pages/Reports';
import Navigation from './components/Navigation';

function App() {
  return (
    <AppProvider>
      <Router>
        <div className="min-h-screen mt-7 bg-gray-50">
          <Navigation />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/protocols" element={<Protocols />} />
              <Route path="/testing" element={<Testing />} />
              <Route path="/reports" element={<Reports />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AppProvider>
  );
}

export default App;