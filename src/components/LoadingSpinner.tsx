import React from "react";

const LoadingSpinner: React.FC = () => (
  <div className="flex items-center justify-center min-h-[400px]">
    <div className="relative">
      {/* Outer glow ring */}
      <div className="absolute inset-0 rounded-full bg-primary-500/20 blur-xl animate-pulse" />
      
      {/* Main spinner container */}
      <div className="relative w-16 h-16">
        {/* Outer ring */}
        <div className="absolute inset-0 rounded-full border-4 border-dark-700" />
        
        {/* Spinning gradient ring */}
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary-500 border-r-accent-500 animate-spin" />
        
        {/* Inner ring */}
        <div className="absolute inset-2 rounded-full border-2 border-transparent border-b-primary-400 border-l-accent-400 animate-spin" 
             style={{ animationDirection: 'reverse', animationDuration: '0.75s' }} />
        
        {/* Center dot */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-3 h-3 rounded-full bg-gradient-to-br from-primary-400 to-accent-500 animate-pulse" />
        </div>
      </div>
      
      {/* Loading text */}
      <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap">
        <span className="text-sm font-medium text-dark-400 animate-pulse">Loading...</span>
      </div>
    </div>
  </div>
);

export default LoadingSpinner;
