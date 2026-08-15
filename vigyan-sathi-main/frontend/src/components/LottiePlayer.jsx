import React, { useEffect, useState } from 'react';
import Lottie from 'lottie-react';

const LottiePlayer = ({ url, fallbackSvg, className = 'w-12 h-12' }) => {
  const [animationData, setAnimationData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    if (!url) return;

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load Lottie animation');
        return res.json();
      })
      .then((data) => {
        if (active) setAnimationData(data);
      })
      .catch((err) => {
        console.warn('Lottie load error, using fallback:', err);
        if (active) setError(true);
      });

    return () => {
      active = false;
    };
  }, [url]);

  if (animationData && !error) {
    return (
      <div className={className}>
        <Lottie animationData={animationData} loop={true} style={{ width: '100%', height: '100%' }} />
      </div>
    );
  }

  // Beautiful animated fallback SVGs if offline/error/loading
  return (
    <div className={`${className} flex items-center justify-center`}>
      {fallbackSvg || (
        <svg className="animate-spin text-indigo-500 w-full h-full" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      )}
    </div>
  );
};

export default LottiePlayer;
