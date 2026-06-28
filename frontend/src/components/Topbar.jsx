import React, { useState, useRef, useEffect } from 'react';
import { HiOutlineMenu, HiOutlineLogout, HiOutlineChevronDown, HiOutlineKey } from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Topbar = ({ title, subtitle, onMenuClick }) => {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : 'U';

  return (
    <header className="sticky top-0 z-20 bg-ink-50/95 backdrop-blur-sm border-b border-ink-100">
      <div className="flex items-center justify-between px-4 sm:px-6 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onMenuClick}
            className="lg:hidden text-ink-600 hover:text-ink-900 p-1"
            aria-label="Open menu"
          >
            <HiOutlineMenu className="text-2xl" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-display font-bold text-ink-900 truncate">{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm text-ink-500 truncate">{subtitle}</p>}
          </div>
        </div>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-2.5 pl-2 pr-1 py-1 rounded-full hover:bg-ink-100 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-ink-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
              {initials}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-sm font-semibold text-ink-900 leading-tight">{user?.name}</p>
              <p className="text-xs text-ink-400 capitalize leading-tight">{user?.role}</p>
            </div>
            <HiOutlineChevronDown className="hidden sm:block text-ink-400 text-sm" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-card-hover border border-ink-100 py-1.5 overflow-hidden">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/profile');
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink-700 hover:bg-ink-50 text-left"
              >
                <HiOutlineKey className="text-base text-ink-400" />
                Account settings
              </button>
              <button
                onClick={logout}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-coral-500 hover:bg-coral-50 text-left"
              >
                <HiOutlineLogout className="text-base" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
