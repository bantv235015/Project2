import React, { useEffect, useRef } from 'react';

const ContextMenu = ({ x, y, item, itemType, onClose, onRename, onDelete, onStar, onDownload, onShare, onRestore, onPermanentDelete }) => {
  const menuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (!menuRef.current?.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const isTrash = !!item?.deletedAt;

  return (
    <div
      ref={menuRef}
      style={{ top: y, left: x, position: 'fixed' }}
      className="z-[999] w-52 bg-surface-container-lowest rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] border border-outline-variant py-2 flex flex-col"
    >
      {isTrash ? (
        <>
          <MenuItem icon="restore" label="Restore" onClick={() => { onRestore(item, itemType); onClose(); }} />
          <div className="h-px bg-outline-variant mx-3 my-1" />
          <MenuItem icon="delete_forever" label="Delete Permanently" onClick={() => { onPermanentDelete(item); onClose(); }} danger />
        </>
      ) : (
        <>
          {itemType === 'file' && (
            <MenuItem icon="download" label="Download" onClick={() => { onDownload(item); onClose(); }} />
          )}
          <MenuItem icon={item?.starred ? 'star_off' : 'star'} label={item?.starred ? 'Remove star' : 'Add star'} onClick={() => { onStar(item, itemType); onClose(); }} />
          <MenuItem icon="edit" label="Rename" onClick={() => { onRename(item, itemType); onClose(); }} />
          <MenuItem icon="share" label="Share" onClick={() => { onShare(item, itemType); onClose(); }} />
          <div className="h-px bg-outline-variant mx-3 my-1" />
          <MenuItem icon="delete" label="Move to Trash" onClick={() => { onDelete(item, itemType); onClose(); }} danger />
        </>
      )}
    </div>
  );
};

const MenuItem = ({ icon, label, onClick, danger }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 text-left font-label-md flex items-center gap-3 transition-colors ${
      danger
        ? 'text-error hover:bg-error-container hover:text-on-error-container'
        : 'text-on-surface hover:bg-surface-variant'
    }`}
  >
    <span className="material-symbols-outlined text-[18px]">{icon}</span>
    {label}
  </button>
);

export default ContextMenu;
