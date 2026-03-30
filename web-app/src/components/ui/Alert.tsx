import React, { useState, useEffect } from 'react';

type AlertType = 'success' | 'error' | 'warning' | 'info';

interface AlertProps {
  type: AlertType;
  title?: string;
  message: string;
  onClose?: () => void;
  className?: string;
  animate?: boolean;
}

const Alert: React.FC<AlertProps> = ({
  type,
  title,
  message,
  onClose,
  className = '',
  animate = true,
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Delayed animation for entrance
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  // Type-specific styles with enhanced visuals
  const typeStyles = {
    success: {
      bg: 'bg-green-50',
      border: 'border-green-400',
      iconColor: 'text-green-500',
      titleColor: 'text-green-800',
      messageColor: 'text-green-700',
      shadow: 'shadow-green-200',
      glow: 'shadow-[0_0_8px_rgba(74,222,128,0.2)]',
    },
    error: {
      bg: 'bg-red-50',
      border: 'border-red-400',
      iconColor: 'text-red-500',
      titleColor: 'text-red-800',
      messageColor: 'text-red-700',
      shadow: 'shadow-red-200',
      glow: 'shadow-[0_0_8px_rgba(248,113,113,0.2)]',
    },
    warning: {
      bg: 'bg-yellow-50',
      border: 'border-yellow-400',
      iconColor: 'text-yellow-500',
      titleColor: 'text-yellow-800',
      messageColor: 'text-yellow-700',
      shadow: 'shadow-yellow-200',
      glow: 'shadow-[0_0_8px_rgba(250,204,21,0.2)]',
    },
    info: {
      bg: 'bg-[#f0f9ff]',
      border: 'border-[#7dd3fc]',
      iconColor: 'text-[#0ea5e9]',
      titleColor: 'text-[#0c4a6e]',
      messageColor: 'text-[#0369a1]',
      shadow: 'shadow-[#bae6fd]',
      glow: 'shadow-[0_0_8px_rgba(56,189,248,0.2)]',
    },
  };

  // Icons for each alert type with enhanced styling
  const icons = {
    success: (
      <div className="p-1 rounded-full bg-green-100">
        <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      </div>
    ),
    error: (
      <div className="p-1 rounded-full bg-red-100">
        <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
      </div>
    ),
    warning: (
      <div className="p-1 rounded-full bg-yellow-100">
        <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
      </div>
    ),
    info: (
      <div className="p-1 rounded-full bg-[#e0f2fe]">
        <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
        </svg>
      </div>
    ),
  };

  const style = typeStyles[type];
  const animation = animate 
    ? `transition-all duration-300 transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`
    : '';

  return (
    <div 
      className={`
        ${style.bg} border-l-4 ${style.border} p-4 mb-4 rounded-r-md shadow-sm
        ${style.glow} ${animation} ${className}
      `}
    >
      <div className="flex">
        <div className={`flex-shrink-0 ${style.iconColor}`}>
          {icons[type]}
        </div>
        <div className="ml-3">
          {title && (
            <h3 className={`text-sm font-semibold ${style.titleColor}`}>{title}</h3>
          )}
          <p className={`text-sm ${style.messageColor} ${title ? 'mt-1' : ''}`}>{message}</p>
        </div>
        {onClose && (
          <div className="ml-auto pl-3">
            <div className="-mx-1.5 -my-1.5">
              <button
                type="button"
                onClick={onClose}
                className={`
                  inline-flex rounded-full p-1.5 ${style.bg} ${style.messageColor} 
                  hover:bg-opacity-80 transition-colors duration-200
                  focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-${type === 'info' ? '[#0ea5e9]' : `${type}-500`}
                `}
              >
                <span className="sr-only">Dismiss</span>
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Alert; 