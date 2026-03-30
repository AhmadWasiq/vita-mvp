import React from 'react';

type BadgeVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'gradient';
type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  label: string;
  className?: string;
  glow?: boolean;
  icon?: React.ReactNode;
}

const Badge: React.FC<BadgeProps> = ({
  variant = 'primary',
  size = 'md',
  label,
  className = '',
  glow = false,
  icon,
}) => {
  // Size styles
  const sizeStyles = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-0.5 text-sm',
    lg: 'px-3 py-1 text-base',
  };

  // Variant styles with enhanced colors and gradients
  const variantStyles = {
    primary: 'bg-[#e0f2fe] text-[#0369a1] border-[#7dd3fc]',
    secondary: 'bg-gray-100 text-gray-800 border-gray-200',
    success: 'bg-green-100 text-green-800 border-green-200',
    danger: 'bg-red-100 text-red-800 border-red-200',
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    info: 'bg-[#f0f9ff] text-[#0c4a6e] border-[#bae6fd]',
    gradient: 'bg-gradient-to-r from-[#e0f2fe] to-[#bae6fd] text-[#0369a1] border-[#38bdf8]',
  };

  // Glow effect for badges
  const glowStyles = glow ? {
    primary: 'shadow-[0_0_10px_rgba(125,211,252,0.5)]',
    secondary: 'shadow-[0_0_10px_rgba(203,213,225,0.5)]',
    success: 'shadow-[0_0_10px_rgba(134,239,172,0.5)]',
    danger: 'shadow-[0_0_10px_rgba(252,165,165,0.5)]',
    warning: 'shadow-[0_0_10px_rgba(253,224,71,0.5)]',
    info: 'shadow-[0_0_10px_rgba(186,230,253,0.5)]',
    gradient: 'shadow-[0_0_10px_rgba(56,189,248,0.5)]',
  }[variant] : '';

  return (
    <span
      className={`
        inline-flex items-center rounded-full border font-medium transition-all
        ${sizeStyles[size]}
        ${variantStyles[variant]}
        ${glowStyles}
        ${className}
      `}
    >
      {icon && <span className="mr-1">{icon}</span>}
      {label}
    </span>
  );
};

export default Badge; 