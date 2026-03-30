import React from 'react';

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  className?: string;
  variant?: 'default' | 'shimmer' | 'pulse' | 'wave';
}

const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 16,
  borderRadius = 4,
  className = '',
  variant = 'shimmer',
}) => {
  const style = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
    borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
  };

  // Different animation variants
  const variantClasses = {
    default: 'animate-pulse bg-[#e0f2fe]',
    shimmer: 'relative overflow-hidden bg-[#e0f2fe] before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-[#38bdf8]/20 before:to-transparent',
    pulse: 'animate-pulse bg-gradient-to-r from-[#e0f2fe] via-[#bae6fd] to-[#e0f2fe]',
    wave: 'relative overflow-hidden bg-[#e0f2fe] before:absolute before:inset-0 before:animate-[wave_3s_ease-in-out_infinite] before:bg-gradient-to-r before:from-transparent before:via-[#38bdf8]/20 before:to-transparent',
  };

  return (
    <div
      style={style}
      className={`shadow-sm ${variantClasses[variant]} ${className}`}
    />
  );
};

// Add keyframes to the global styles
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.textContent = `
    @keyframes shimmer {
      100% {
        transform: translateX(100%);
      }
    }
    
    @keyframes wave {
      0% {
        transform: translateX(-100%) scale(1);
      }
      50% {
        transform: translateX(100%) scale(1.5);
      }
      100% {
        transform: translateX(-100%) scale(1);
      }
    }
  `;
  document.head.appendChild(styleSheet);
}

export default Skeleton; 