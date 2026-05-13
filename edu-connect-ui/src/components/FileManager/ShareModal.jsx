import React, { useState, useEffect } from 'react';
import api from '../../services/api';

const ShareModal = ({ item, itemType, onClose }) => {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState('viewer');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (query.length < 2) { setUsers([]); return; }
    const t = setTimeout(async () => {
      try {
        const { data } = await api.get(`/users/search?q=${query}`);
        setUsers(data);
      } catch { /* ignore */ }
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const handleShare = async (userId) => {
    try {
      await api.post('/share', { itemId: item._id, itemType, userId, role });
      setMessage('Shared successfully!');
      setQuery('');
      setUsers([]);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error sharing');
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest rounded-2xl w-full max-w-lg p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-h3 text-h3 text-on-surface">Share "{item?.name}"</h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-surface-variant text-outline">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex gap-3 mb-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or email..."
            className="flex-1 border border-outline-variant rounded-xl px-4 py-2 bg-surface text-on-surface focus:outline-none focus:border-primary"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="border border-outline-variant rounded-xl px-3 py-2 bg-surface text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
          </select>
        </div>

        {users.length > 0 && (
          <ul className="border border-outline-variant rounded-xl overflow-hidden mb-3 divide-y divide-outline-variant">
            {users.map(u => (
              <li key={u._id} className="flex items-center gap-3 p-3 hover:bg-surface-variant">
                <img src={u.avatar || 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png'} className="w-8 h-8 rounded-full object-cover" alt="" />
                <div className="flex-1 min-w-0">
                  <p className="font-label-md text-on-surface truncate">{u.name}</p>
                  <p className="text-xs text-outline truncate">{u.email}</p>
                </div>
                <button
                  onClick={() => handleShare(u._id)}
                  className="px-3 py-1 bg-primary text-on-primary rounded-lg text-xs font-medium hover:bg-primary/90"
                >
                  Share
                </button>
              </li>
            ))}
          </ul>
        )}

        {message && <p className={`text-sm mt-1 ${message.includes('success') ? 'text-secondary' : 'text-error'}`}>{message}</p>}

        <div className="flex justify-end mt-4">
          <button onClick={onClose} className="px-5 py-2 rounded-lg bg-surface-variant text-on-surface-variant font-label-md hover:bg-outline-variant transition-colors">
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
