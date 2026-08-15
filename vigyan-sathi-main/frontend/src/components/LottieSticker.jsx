import React from 'react';
import LottieRaw from 'lottie-react';

const Lottie = LottieRaw.default || LottieRaw;

const LottieSticker = ({ data, style = {}, loop = true, speed = 1, className = '' }) => {
  if (!data) return null;
  const animData = data.default || data;
  return <Lottie animationData={animData} loop={loop} style={style} className={className} speed={speed} />;
};

export default LottieSticker;