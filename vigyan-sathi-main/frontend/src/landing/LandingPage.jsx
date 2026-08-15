import React from 'react';
import LandingHeader from './components/LandingHeader';
import Hero from './components/Hero';
import Features from './components/Features';
import GamesShowcase from './components/GamesShowcase';
import HowItWorks from './components/HowItWorks';
import Curriculum from './components/Curriculum';
import OfflineSection from './components/OfflineSection';
import Faq from './components/Faq';
import Footer from './components/Footer';

const LandingPage = ({ setActiveTab, theme = 'light', onToggleTheme }) => {
  return (
    <div id="top" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <LandingHeader setActiveTab={setActiveTab} theme={theme} onToggleTheme={onToggleTheme} />
      <div style={{ flexGrow: 1 }}>
        <Hero setActiveTab={setActiveTab} />
        <Features />
        <GamesShowcase setActiveTab={setActiveTab} />
        <HowItWorks />
        <Curriculum />
        <OfflineSection setActiveTab={setActiveTab} />
        <Faq />
      </div>
      <Footer setActiveTab={setActiveTab} />
    </div>
  );
};

export default LandingPage;