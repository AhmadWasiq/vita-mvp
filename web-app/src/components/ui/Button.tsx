import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'gradient';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  fullWidth = false,
  icon,
  rightIcon,
  children,
  className,
  disabled,
  ...props
}) => {
  // Base styles
  const baseStyles = "inline-flex items-center justify-center font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-300 shadow-sm";
  
  // Size styles
  const sizeStyles = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-5 py-2.5 text-base"
  };
  
  // Variant styles - enhanced with gradients and more vibrant colors
  const variantStyles = {
    primary: "text-white bg-[#0ea5e9] hover:bg-[#0284c7] focus:ring-[#0ea5e9] border border-transparent hover:shadow-md hover:shadow-[#0ea5e9]/20 active:translate-y-0.5",
    secondary: "text-[#0369a1] bg-[#e0f2fe] hover:bg-[#bae6fd] focus:ring-[#0ea5e9] border border-transparent hover:shadow-md hover:shadow-[#bae6fd]/40 active:translate-y-0.5",
    outline: "text-[#0369a1] bg-white hover:bg-[#f0f9ff] focus:ring-[#0ea5e9] border border-[#7dd3fc] hover:border-[#0ea5e9] hover:shadow-md hover:shadow-[#bae6fd]/20 active:translate-y-0.5",
    danger: "text-white bg-red-600 hover:bg-red-700 focus:ring-red-500 border border-transparent hover:shadow-md hover:shadow-red-500/20 active:translate-y-0.5",
    gradient: "text-white bg-gradient-to-r from-[#0c4a6e] via-[#0284c7] to-[#38bdf8] hover:from-[#075985] hover:via-[#0369a1] hover:to-[#0ea5e9] focus:ring-[#0ea5e9] border border-transparent hover:shadow-lg hover:shadow-[#0ea5e9]/30 active:translate-y-0.5"
  };
  
  // Disabled styles
  const disabledStyles = "opacity-60 cursor-not-allowed transform-none shadow-none";
  
  // Width styles
  const widthStyles = fullWidth ? "w-full" : "";
  
  // Combine all styles
  const buttonStyles = `
    ${baseStyles}
    ${sizeStyles[size]}
    ${variantStyles[variant]}
    ${disabled || isLoading ? disabledStyles : ""}
    ${widthStyles}
    ${className || ""}
  `.trim();

  return (
    <button
      className={buttonStyles}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Loading...
        </>
      ) : (
        <>
          {icon && <span className="mr-2">{icon}</span>}
          {children}
          {rightIcon && <span className="ml-2">{rightIcon}</span>}
        </>
      )}
    </button>
  );
};

export default Button; 