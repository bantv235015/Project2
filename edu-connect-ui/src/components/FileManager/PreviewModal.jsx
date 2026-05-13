import React from 'react';

const PREVIEW_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf'];

const PreviewModal = ({ file, onClose }) => {
  if (!file) return null;

  const canPreview = PREVIEW_TYPES.includes(file.mimeType);
  const src = `http://localhost:5000/uploads/${file.storagePath}`;
  const isImage = file.mimeType.startsWith('image/');

  return (
    <div className="fixed inset-0 z-[1000] bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-outline-variant">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary">{isImage ? 'image' : 'picture_as_pdf'}</span>
            <h3 className="font-label-md text-on-surface truncate max-w-md">{file.name}</h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-surface-variant text-outline transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Preview body */}
        <div className="flex-1 overflow-auto flex items-center justify-center bg-slate-900/30 p-4">
          {!canPreview ? (
            <div className="flex flex-col items-center gap-4 text-on-surface-variant">
              <span className="material-symbols-outlined text-6xl">insert_drive_file</span>
              <p className="font-body-md">Preview not available for this file type.</p>
            </div>
          ) : isImage ? (
            <img src={src} alt={file.name} className="max-w-full max-h-full object-contain rounded-lg" />
          ) : (
            <iframe src={src} title={file.name} className="w-full h-[70vh] rounded-lg border-0" />
          )}
        </div>
      </div>
    </div>
  );
};

export default PreviewModal;
