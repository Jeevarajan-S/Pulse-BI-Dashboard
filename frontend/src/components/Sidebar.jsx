import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  HiOutlineViewGrid,
  HiOutlineUsers,
  HiOutlineCube,
  HiOutlineShoppingCart,
  HiOutlineDocumentReport,
  HiOutlineUserGroup,
  HiOutlineChartSquareBar,
} from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Overview', icon: HiOutlineViewGrid },
  { to: '/sales', label: 'Sales & Trends', icon: HiOutlineChartSquareBar },
  { to: '/customers', label: 'Customers', icon: HiOutlineUsers },
  { to: '/products', label: 'Products', icon: HiOutlineCube },
  { to: '/orders', label: 'Orders', icon: HiOutlineShoppingCart },
  { to: '/reports', label: 'Reports', icon: HiOutlineDocumentReport },
];

const Sidebar = ({ open, onClose }) => {
  const { isAdmin } = useAuth();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-ink-950/40 z-30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed lg:static z-40 top-0 left-0 h-full w-64 bg-ink-950 text-ink-100 flex flex-col transition-transform duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center gap-2.5 px-6 py-6">
          <div className="w-8 h-8 rounded-lg bg-accent-500 flex items-center justify-center font-display font-bold text-ink-950 text-sm">
            P
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-white">
            Pulse <span className="text-accent-400">BI</span>
          </span>
        </div>

        <nav className="flex-1 px-3 space-y-1 mt-2">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-500/15 text-accent-300'
                    : 'text-ink-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="text-lg shrink-0" />
              {label}
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-500/15 text-accent-300'
                    : 'text-ink-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <HiOutlineUserGroup className="text-lg shrink-0" />
              Team & Admin
            </NavLink>
          )}
        </nav>

        <div className="px-6 py-5 border-t border-white/10">
          <p className="text-xs text-ink-400 leading-relaxed">
            Pulse BI v1.0
            <br />
            Internal Analytics Suite
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
