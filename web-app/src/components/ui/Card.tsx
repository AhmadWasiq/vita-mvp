import React from 'react';

type PaddingSize = 'none' | 'sm' | 'md' | 'lg';
type CardVariant = 'default' | 'gradient' | 'bordered' | 'elevated';

export interface CardProps {
  children: React.ReactNode;
  title?: React.ReactNode;
  titleAction?: React.ReactNode;
  footer?: React.ReactNode;
  padding?: PaddingSize;
  className?: string;
  variant?: CardVariant;
  hoverEffect?: boolean;
}

const Card: React.FC<CardProps> = ({
  children,
  title,
  titleAction,
  footer,
  padding = 'md',
  className = '',
  variant = 'default',
  hoverEffect = true,
}) => {
  const paddingStyles = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  // Base styles for different card variants
  const variantStyles = {
    default: "bg-white border border-[#e0f2fe]",
    gradient: "bg-gradient-to-br from-white to-[#f0f9ff] border border-[#e0f2fe]",
    bordered: "bg-white border-2 border-[#38bdf8]",
    elevated: "bg-white border border-[#e0f2fe] shadow-lg shadow-[#bae6fd]/20",
  };

  // Title styles for different variants
  const titleStyles = {
    default: "text-[#0c4a6e]",
    gradient: "text-[#0c4a6e]",
    bordered: "text-[#0369a1]",
    elevated: "bg-gradient-to-r from-[#0c4a6e] to-[#0284c7] text-white px-4 py-5 sm:px-6 rounded-t-lg",
  };

  // Footer styles for different variants
  const footerStyles = {
    default: "bg-[#f0f9ff] border-t border-[#e0f2fe]",
    gradient: "bg-gradient-to-r from-[#f0f9ff] to-[#e0f2fe] border-t border-[#bae6fd]",
    bordered: "bg-[#f0f9ff] border-t-2 border-[#38bdf8]",
    elevated: "bg-[#f0f9ff] border-t border-[#e0f2fe]",
  };

  // Hover effect
  const hoverStyles = hoverEffect ? "transition-all duration-300 hover:shadow-lg hover:shadow-[#bae6fd]/25 hover:-translate-y-1" : "";

  return (
    <div 
      className={`
        overflow-hidden rounded-lg shadow-md ${variantStyles[variant]} ${hoverStyles} ${className}
      `}
    >
      {title && (
        <div className={`
          flex justify-between items-center 
          ${variant === 'elevated' ? titleStyles.elevated : "px-4 py-5 sm:px-6"}
        `}>
          <h3 className={`text-lg leading-6 font-medium ${variant !== 'elevated' ? titleStyles[variant] : ''}`}>
            {title}
          </h3>
          {titleAction && <div>{titleAction}</div>}
        </div>
      )}
      <div className={`${title ? (variant === 'bordered' ? 'border-t-2 border-[#38bdf8]' : 'border-t border-[#e0f2fe]') : ''} ${paddingStyles[padding]}`}>
        {children}
      </div>
      
      {footer && (
        <div className={`px-4 py-4 sm:px-6 ${footerStyles[variant]}`}>
          {footer}
        </div>
      )}
    </div>
  );
};

export default Card; 