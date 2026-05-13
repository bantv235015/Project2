import React, { useState, useEffect } from 'react';

const RenameModal = ({ item, itemType, onConfirm, onClose }) => {
  const [name, setName] = useState(item?.name || '');

  useEffect(() => setName(item?.name || ''), [item]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim()) onConfirm(item, itemType, name.trim());
  };

  return (
    <div className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest rounded-2xl w-full max-w-md p-6 shadow-2xl">
        <h3 className="font-h3 text-h3 text-on-surface mb-4">Rename {itemType}</h3>
        <form onSubmit={handleSubmit}>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-outline-variant rounded-xl px-4 py-3 bg-surface text-on-surface focus:outline-none focus:border-primary mb-4"
            placeholder="Enter new name"
          />
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-5 py-2 rounded-lg text-on-surface-variant hover:bg-surface-variant font-label-md transition-colors">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-on-primary font-label-md hover:bg-primary/90 transition-colors">
              Rename
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RenameModal;
