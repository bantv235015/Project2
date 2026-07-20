import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import api from '../../services/api';

const API_ORIGIN = api.defaults.baseURL?.replace(/\/api\/?$/, '') || 'http://localhost:5000';

const resolveAssetUrl = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

const SideNavBar = () => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupForm, setGroupForm] = useState({ name: '', avatar: '', coverImage: '' });
  const [groupError, setGroupError] = useState('');

  const navItems = [
    { name: 'Home', icon: 'home', path: '/home' },
    { name: 'Chat', icon: 'chat_bubble', path: '/chat' },
    { name: 'Documents', icon: 'description', path: '/documents' },
    { name: 'Live', icon: 'live_tv', path: '/live' },
  ];

  useEffect(() => {
    let isActive = true;

    api.get('/groups')
      .then(({ data }) => {
        if (isActive) setGroups(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (isActive) setGroups([]);
      });

    return () => {
      isActive = false;
    };
  }, []);

  const handleCreateGroup = async (event) => {
    event.preventDefault();
    setGroupError('');

    if (!groupForm.name.trim()) {
      setGroupError('Group name is required.');
      return;
    }

    try {
      const { data } = await api.post('/groups', {
        name: groupForm.name.trim(),
        avatar: groupForm.avatar.trim(),
        coverImage: groupForm.coverImage.trim()
      });
      setGroups((current) => [data, ...current]);
      setGroupForm({ name: '', avatar: '', coverImage: '' });
      setShowCreateGroup(false);
      navigate(`/groups/${data._id}`);
    } catch (error) {
      setGroupError(error.response?.data?.message || 'Could not create group.');
    }
  };

  return (
    <>
      {/* Web Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-50 dark:bg-slate-950 border-r border-slate-100 dark:border-slate-800 fixed left-0 top-16 h-[calc(100vh-64px)] overflow-y-auto pt-4 z-40">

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

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="px-4 mb-2 flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="font-label-sm text-label-sm uppercase">Group</span>
              <button
                type="button"
                onClick={() => setShowCreateGroup(true)}
                className="p-1 rounded-full hover:bg-white dark:hover:bg-slate-900 hover:text-blue-500 transition-colors"
                aria-label="Create group"
              >
                <span className="material-symbols-outlined text-[20px]">add_circle</span>
              </button>
            </div>
            <NavLink
              to="/groups"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 transition-all rounded-lg cursor-pointer active:translate-x-1 ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/20 border-r-4 border-blue-500'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-900 hover:text-blue-500'
                }`
              }
            >
              <span className="material-symbols-outlined">groups</span>
              <span className="font-label-md text-label-md">All Groups</span>
            </NavLink>
            <div className="mt-1 flex flex-col gap-1">
              {groups.map((group) => (
                <NavLink
                  key={group._id}
                  to={`/groups/${group._id}`}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2.5 transition-all rounded-lg cursor-pointer ${
                      isActive
                        ? 'text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/20 border-r-4 border-blue-500'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-900 hover:text-blue-500'
                    }`
                  }
                >
                  {group.avatar ? (
                    <img alt="" src={resolveAssetUrl(group.avatar)} className="w-7 h-7 rounded-lg object-cover border border-surface-variant" />
                  ) : (
                    <span className="material-symbols-outlined">group</span>
                  )}
                  <span className="font-label-md text-label-md truncate">{group.name}</span>
                </NavLink>
              ))}
            </div>
          </div>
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
        <NavLink to="/groups" className={({ isActive }) => `flex flex-col items-center p-2 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`}>
          {({ isActive }) => (
            <>
              <span className="material-symbols-outlined" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>groups</span>
              <span className={`text-xs font-lexend mt-1 ${isActive ? 'font-medium' : ''}`}>Groups</span>
            </>
          )}
        </NavLink>
      </nav>

      {showCreateGroup && (
        <div className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateGroup} className="w-full max-w-md bg-surface-container-lowest rounded-xl p-6 shadow-2xl border border-surface-container-high">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-h3 text-h3 text-on-surface">Create Group</h2>
              <button type="button" onClick={() => setShowCreateGroup(false)} className="p-2 rounded-full hover:bg-surface-container text-outline">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="flex flex-col gap-3">
              <input
                value={groupForm.name}
                onChange={(event) => setGroupForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Group name"
                className="w-full border border-outline-variant rounded-lg px-3 py-2 bg-surface text-on-surface focus:outline-none focus:border-primary"
              />
              <input
                value={groupForm.avatar}
                onChange={(event) => setGroupForm((current) => ({ ...current, avatar: event.target.value }))}
                placeholder="Avatar image URL"
                className="w-full border border-outline-variant rounded-lg px-3 py-2 bg-surface text-on-surface focus:outline-none focus:border-primary"
              />
              <input
                value={groupForm.coverImage}
                onChange={(event) => setGroupForm((current) => ({ ...current, coverImage: event.target.value }))}
                placeholder="Cover image URL"
                className="w-full border border-outline-variant rounded-lg px-3 py-2 bg-surface text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            {groupError ? <p className="mt-3 font-label-md text-error">{groupError}</p> : null}
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setShowCreateGroup(false)} className="px-4 py-2 rounded-lg bg-surface-container text-on-surface-variant font-label-md">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md">
                Create
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default SideNavBar;
