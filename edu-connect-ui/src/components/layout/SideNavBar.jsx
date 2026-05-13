import React from 'react';
import { NavLink } from 'react-router-dom';

const SideNavBar = () => {
  const navItems = [
    { name: 'Home', icon: 'home', path: '/home' },
    { name: 'Chat', icon: 'chat_bubble', path: '/chat' },
    { name: 'Documents', icon: 'description', path: '/documents' },
    { name: 'Live', icon: 'live_tv', path: '/live' },
  ];

  return (
    <>
      {/* Web Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-50 dark:bg-slate-950 border-r border-slate-100 dark:border-slate-800 fixed left-0 top-16 h-[calc(100vh-64px)] overflow-y-auto pt-4 z-40">
        <div className="px-4 mb-6">
          <div className="flex items-center gap-3 p-3 bg-white rounded-xl shadow-sm border border-surface-variant">
            <img alt="School Logo" className="w-10 h-10 rounded-lg object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDCdKvLlYgtDCjf9HKjVg4GVXgk-CxshFjDCeH0BB9E-XERm3qddJKNoPl7NNVWDGlC34pPumXCtv_L9CYE8rA2sFow6txOB_CpNCSkxlg0b19-AnUa5n7dXb9zRUoy1P4YhY7xBJtEQ29q4YbigMJpboCEKQ_e3TXQJwSQA9o9BZWMKu6i2H6bDTPNFpkHxyO6zK1QWQr8fBpdZx0hUv5cJP7ZQlc3K8EpJqOFKGXqLNRm7EFTp98xEwlRbiRPeoR6Jpu2nF54qy8" />
            <div>
              <h2 className="font-label-md text-label-md text-on-surface">Learning Hub</h2>
              <p className="font-label-sm text-label-sm text-on-surface-variant">Academic Portal</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 flex flex-col gap-1 px-2 font-lexend text-sm font-medium">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 transition-all rounded-lg cursor-pointer active:translate-x-1 ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/20 border-r-4 border-blue-500'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-900 hover:text-blue-500'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className="material-symbols-outlined"
                    style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
                  >
                    {item.icon}
                  </span>
                  <span className={`font-label-md text-label-md ${isActive ? 'font-semibold' : ''}`}>
                    {item.name}
                  </span>
                </>
              )}
            </NavLink>
          ))}
          <NavLink
              to="/network"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 transition-all rounded-lg cursor-pointer active:translate-x-1 ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/20 border-r-4 border-blue-500'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-900 hover:text-blue-500'
                }`
              }
            >
             <span className="material-symbols-outlined">badge</span>
             <span className="font-label-md text-label-md">Network</span>
          </NavLink>
        </nav>

        <div className="p-4 mt-auto">
          <NavLink to="/live" className="w-full py-3 bg-primary text-on-primary font-label-md text-label-md rounded-lg shadow-sm hover:bg-primary-container hover:text-on-primary-container transition-colors shadow-[0_4px_12px_rgba(0,93,167,0.15)] flex items-center justify-center gap-2">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>videocam</span>
            Start Session
          </NavLink>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 w-full bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shadow-lg flex justify-around items-center h-16 z-50">
        <NavLink to="/home" className={({ isActive }) => `flex flex-col items-center p-2 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`}>
          {({ isActive }) => (
            <>
              <span className="material-symbols-outlined" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>home</span>
              <span className={`text-xs font-lexend mt-1 ${isActive ? 'font-medium' : ''}`}>Home</span>
            </>
          )}
        </NavLink>
        <NavLink to="/documents" className={({ isActive }) => `flex flex-col items-center p-2 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`}>
          {({ isActive }) => (
            <>
              <span className="material-symbols-outlined" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>description</span>
              <span className={`text-xs font-lexend mt-1 ${isActive ? 'font-medium' : ''}`}>Docs</span>
            </>
          )}
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => `flex flex-col items-center p-2 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`}>
          {({ isActive }) => (
            <>
              <span className="material-symbols-outlined" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>account_circle</span>
              <span className={`text-xs font-lexend mt-1 ${isActive ? 'font-medium' : ''}`}>Profile</span>
            </>
          )}
        </NavLink>
      </nav>
    </>
  );
};

export default SideNavBar;
