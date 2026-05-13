import React, { useCallback } from 'react';

const UploadZone = ({ onFiles, children }) => {
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) onFiles(files);
  }, [onFiles]);

  return (
    <div
      className="relative flex-1 flex flex-col"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {children}
      {/* Drop overlay — only shown while dragging */}
      <div className="drag-overlay pointer-events-none absolute inset-0 hidden items-center justify-center rounded-xl border-2 border-dashed border-primary bg-primary/5 z-10">
        <div className="flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-5xl text-primary">upload_file</span>
          <p className="font-label-md text-primary">Drop files to upload</p>
        </div>
      </div>
    </div>
  );
};

export default UploadZone;
