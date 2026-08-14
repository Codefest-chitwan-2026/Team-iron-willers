import React, { useState } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import FloatingNavbar from './components/FloatingNavbar';
import Home from './screens/Home';
import Landing from './screens/Landing';

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [username, setUsername] = useState('Explorer');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const changeTab = (tab) => setActiveTab(tab);

  return (
    <div className="app-container">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={changeTab} 
        username={username}
        scores={[]}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="main-wrapper">
        <Header 
          username={username} 
          searchQuery={searchQuery}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onSearchChange={setSearchQuery}
        />

        <main className="main-content">
          {activeTab === 'home' && (
            <Home 
              setActiveTab={changeTab} 
              username={username} 
              scores={[]} 
              questions={[]}
            />
          )}

          {activeTab === 'landing' && (
            <Landing setActiveTab={changeTab} />
          )}
        </main>
      </div>

      <FloatingNavbar activeTab={activeTab} setActiveTab={changeTab} />
    </div>
  );
}

export default App;
