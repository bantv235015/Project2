import React, { useContext } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

const TopNavBar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 shadow-sm dark:shadow-none fixed top-0 z-50 flex justify-between items-center w-full px-6 py-3 h-16">
      <div className="flex items-center gap-4">
        <span className="text-xl font-bold tracking-tight text-blue-600 dark:text-blue-400 font-h3 text-h3">EduConnect</span>
      </div>
      
      {/* Search Bar - Hidden on mobile */}
      <div className="flex-1 max-w-md mx-4 hidden md:block">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant">search</span>
          <input className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-surface-variant rounded-full focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-body-md text-body-md transition-shadow duration-200 shadow-sm" placeholder="Search..." type="text"/>
        </div>
      </div>
      
      <div className="flex items-center gap-4">
        <button className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95 duration-200">
          <span className="material-symbols-outlined">notifications</span>
        </button>
        <button className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95 duration-200 hidden sm:block">
          <span className="material-symbols-outlined">settings</span>
        </button>
        <div className="flex items-center gap-2">
          {user && <span className="font-label-md text-on-surface hidden sm:block">{user.name}</span>}
          <NavLink to="/profile">
            <img alt="User Profile" className="w-8 h-8 rounded-full border border-surface-variant cursor-pointer hover:border-primary transition-colors object-cover" src={user?.avatar || "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png"}/>
          </NavLink>
          <button onClick={handleLogout} className="p-2 text-error hover:bg-error-container rounded-full transition-colors" title="Logout">
            <span className="material-symbols-outlined text-[20px]">logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default TopNavBar;
