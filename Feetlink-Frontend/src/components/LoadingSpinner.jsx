import React from 'react';

const LoadingSpinner = ({ size = 'small', color = 'currentColor' }) => {
  const sizeClasses = {
    small: 'w-5 h-5',
    medium: 'w-8 h-8',
    large: 'w-12 h-12'
  };

  return (
    <div
      className={`loading-spinner ${sizeClasses[size]}`}
      style={{
        border: `2px solid transparent`,
        borderTop: `2px solid ${color}`,
        borderRadius: '50%',
        width: size === 'small' ? '20px' : size === 'medium' ? '32px' : '48px',
        height: size === 'small' ? '20px' : size === 'medium' ? '32px' : '48px',
        animation: 'spin 1s linear infinite',
        display: 'inline-block'
      }}
      role="status"
      aria-label="Loading"
    />
  );
};

export default LoadingSpinner;