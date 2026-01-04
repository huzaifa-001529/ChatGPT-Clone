import React from 'react';

interface ChatHeaderProps {
  title: string;
  onMenuClick: () => void;
  onSignInClick: () => void;
  isAuthenticated: boolean;
}

export default function ChatHeader({
  title,
  onMenuClick,
  onSignInClick,
  isAuthenticated,
}: ChatHeaderProps) {
  return (
    <header className="h-16 border-b border-gray-800 bg-gray-900/95 backdrop-blur-xl flex items-center justify-between px-4 sticky top-0 z-30">
      {/* Left side - Menu button and title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <div>
            <h1 className="font-semibold text-white truncate max-w-[200px] sm:max-w-xs lg:max-w-md">
              {title || 'New Chat'}
            </h1>
            <p className="text-xs text-gray-500 hidden sm:block">Powered by GPT-4o Mini</p>
          </div>
        </div>
      </div>

      {/* Right side - Actions */}
      <div className="flex items-center gap-2">
        {/* Model indicator */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-gray-800/50 rounded-lg border border-gray-700/50">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-gray-400">GPT-4o Mini</span>
        </div>

        {!isAuthenticated && (
          <button
            onClick={onSignInClick}
            className="px-4 py-2 bg-white hover:bg-gray-100 text-gray-900 rounded-xl font-medium transition-all text-sm shadow-lg shadow-white/10"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
