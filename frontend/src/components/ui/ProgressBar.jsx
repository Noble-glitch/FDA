import React from 'react';

const ProgressBar = ({ value, color = '#c9a227', className = '' }) => {
  return (
    <div className={`w-full bg-white/10 rounded-full h-2 ${className}`}>
      <div
        className="h-2 rounded-full transition-all duration-300"
        style={{
          width: `${Math.min(100, Math.max(0, value))}%`,
          backgroundColor: color,
        }}
      />
    </div>
  );
};

export default ProgressBar;