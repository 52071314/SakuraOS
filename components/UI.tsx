import React from 'react';

interface GlassProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const GlassContainer: React.FC<GlassProps> = ({ children, className = '', onClick }) => (
  <div 
    onClick={onClick}
    className={`bg-glass-pink backdrop-blur-md border border-glass-pinkBorder shadow-lg rounded-xl ${className}`}
    style={{
      backgroundColor: 'rgba(255, 230, 240, 0.45)', // Pink tint
      borderColor: 'rgba(255, 255, 255, 0.3)',
    }}
  >
    {children}
  </div>
);

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }> = ({ 
  children, className = '', variant = 'primary', ...props 
}) => {
  const baseStyle = "px-4 py-2 rounded-lg transition-all active:scale-95 font-medium flex items-center justify-center gap-2";
  const variants = {
    primary: "bg-pink-500 hover:bg-pink-600 text-white shadow-md",
    secondary: "bg-white/50 hover:bg-white/70 text-gray-800 border border-white/40",
    danger: "bg-red-500 hover:bg-red-600 text-white",
  };

  return (
    <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
  <input 
    className="w-full bg-white/40 border border-white/50 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-pink-400 placeholder-gray-500 text-gray-800"
    {...props}
  />
);
