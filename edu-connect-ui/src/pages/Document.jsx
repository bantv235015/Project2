import React, { useState, useEffect, useCallback, useRef, useContext } from 'react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import BreadcrumbNav from '../components/FileManager/BreadcrumbNav';
import UploadZone from '../components/FileManager/UploadZone';
import ContextMenu from '../components/FileManager/ContextMenu';
import RenameModal from '../components/FileManager/RenameModal';
import PreviewModal from '../components/FileManager/PreviewModal';
import ShareModal from '../components/FileManager/ShareModal';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatSize = (bytes) => {
  if (!bytes) return '--';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
};

const formatDate = (d) => d ? new Date(d).toLocaleDateString('vi-VN') : '--';

const getFileIcon = (mimeType) => {
  if (!mimeType) return { icon: 'folder', color: 'text-primary' };
  if (mimeType.startsWith('image/')) return { icon: 'image', color: 'text-secondary' };
  if (mimeType === 'application/pdf') return { icon: 'picture_as_pdf', color: 'text-error' };
  if (mimeType.includes('word')) return { icon: 'description', color: 'text-primary' };
  if (mimeType.includes('sheet') || mimeType.includes('excel')) return { icon: 'table_chart', color: 'text-secondary' };
  return { icon: 'insert_drive_file', color: 'text-outline' };
};

// ─── Sidebar item ──────────────────────────────────────────────────────────
const SidebarItem = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-sm px-md py-sm rounded-lg text-left transition-colors ${
      active ? 'bg-primary-fixed text-on-primary-container font-medium' : 'hover:bg-surface-container text-on-surface-variant'
    }`}
  >
    <span className={`material-symbols-outlined ${active ? 'text-primary' : 'text-outline'}`}
      style={active ? { fontVariationSettings: "'FILL' 1" } : {}}>
      {icon}
    </span>
    {label}
  </button>
);

// ─── Upload progress bar ──────────────────────────────────────────────────
const UploadProgressBar = ({ progress, fileName }) => (
  <div className="fixed bottom-6 right-6 z-50 bg-surface-container-lowest rounded-xl shadow-2xl border border-outline-variant p-4 w-72">
    <div className="flex items-center gap-3 mb-3">
      <span className="material-symbols-outlined text-primary">upload</span>
      <p className="font-label-md text-on-surface truncate flex-1">{fileName}</p>
      <span className="font-label-sm text-outline text-sm">{progress}%</span>
    </div>
    <div className="w-full h-1.5 bg-surface-variant rounded-full overflow-hidden">
      <div
        className="h-full bg-primary rounded-full transition-all duration-300"
        style={{ width: `${progress}%` }}
      />
    </div>
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────
const Document = () => {
  const { user } = useContext(AuthContext);

  // Navigation state
  const [section, setSection] = useState('my-files'); // 'my-files' | 'starred' | 'recent' | 'trash' | 'shared'
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [breadcrumb, setBreadcrumb] = useState([]);

  // Data state
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // UI state
  const [view, setView] = useState('list'); // 'list' | 'grid'
  const [contextMenu, setContextMenu] = useState(null); // { x, y, item, itemType }
  const [renameTarget, setRenameTarget] = useState(null); // { item, itemType }
  const [shareTarget, setShareTarget] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(null); // { progress, fileName }
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);

  const fileInputRef = useRef(null);

  // ─── Data fetching ──────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      if (section === 'my-files') {
        const [fRes, fiRes] = await Promise.all([
          api.get(`/folders?parentId=${currentFolderId || ''}`),
          api.get(`/files?folderId=${currentFolderId || ''}`)
        ]);
        setFolders(fRes.data);
        setFiles(fiRes.data);
      } else if (section === 'starred') {
        const { data } = await api.get('/files/starred');
        setFolders([]); setFiles(data);
      } else if (section === 'recent') {
        const { data } = await api.get('/files/recent');
        setFolders([]); setFiles(data);
      } else if (section === 'trash') {
        const { data } = await api.get('/files/trash');
        setFolders([]); setFiles(data);
      } else if (section === 'shared') {
        const { data } = await api.get('/share/shared-with-me');
        setFolders(data.folders || []); setFiles(data.files || []);
      }
    } catch (err) {
      console.error('fetchData error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [section, currentFolderId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Breadcrumb
  useEffect(() => {
    if (!currentFolderId) { setBreadcrumb([]); return; }
    api.get(`/folders/${currentFolderId}/breadcrumb`)
      .then(({ data }) => setBreadcrumb(data))
      .catch(() => setBreadcrumb([]));
  }, [currentFolderId]);

  // ─── Navigation ──────────────────────────────────────────────────────────
  const openFolder = (folder) => {
    setCurrentFolderId(folder._id);
    setSection('my-files');
  };

  const navigateToBreadcrumb = (folderId) => {
    setCurrentFolderId(folderId);
    setSection('my-files');
  };

  // ─── Upload ─────────────────────────────────────────────────────────────
  const uploadFiles = useCallback(async (fileList) => {
    for (const file of fileList) {
      const formData = new FormData();
      formData.append('file', file);
      if (currentFolderId) formData.append('folderId', currentFolderId);

      setUploadProgress({ progress: 0, fileName: file.name });

      try {
        await api.post('/files/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (e) => {
            const pct = Math.round((e.loaded * 100) / e.total);
            setUploadProgress({ progress: pct, fileName: file.name });
          }
        });
        await fetchData();
      } catch (err) {
        console.error('Upload error:', err);
      } finally {
        setTimeout(() => setUploadProgress(null), 1000);
      }
    }
  }, [currentFolderId, fetchData]);

  // ─── Create folder ────────────────────────────────────────────────────────
  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    try {
      await api.post('/folders', { name: newFolderName.trim(), parentId: currentFolderId });
      setNewFolderName('');
      setShowNewFolder(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating folder');
    }
  };

  // ─── Star ─────────────────────────────────────────────────────────────────
  const handleStar = async (item, itemType) => {
    try {
      const endpoint = itemType === 'folder' ? `/folders/${item._id}` : `/files/${item._id}`;
      await api.patch(endpoint, { starred: !item.starred });
      fetchData();
    } catch (err) { console.error(err); }
  };

  // ─── Delete ───────────────────────────────────────────────────────────────
  const handleDelete = async (item, itemType) => {
    try {
      if (itemType === 'folder') await api.delete(`/folders/${item._id}`);
      else await api.delete(`/files/${item._id}`);
      fetchData();
    } catch (err) { console.error(err); }
  };

  // ─── Rename confirm ───────────────────────────────────────────────────────
  const handleRenameConfirm = async (item, itemType, newName) => {
    try {
      if (itemType === 'folder') await api.patch(`/folders/${item._id}`, { name: newName });
      else await api.patch(`/files/${item._id}`, { name: newName });
      setRenameTarget(null);
      fetchData();
    } catch (err) { console.error(err); }
  };

  // ─── Download ─────────────────────────────────────────────────────────────
  const handleDownload = async (file) => {
    const token = localStorage.getItem('token');
    const url = `http://localhost:5000/api/files/${file._id}/download`;
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    // Carry auth header via fetch then create blob URL
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      a.href = blobUrl;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (err) { console.error(err); }
  };

  // ─── Restore + Permanent delete ───────────────────────────────────────────
  const handleRestore = async (item) => {
    await api.post(`/files/${item._id}/restore`);
    fetchData();
  };

  const handlePermanentDelete = async (item) => {
    if (window.confirm(`Permanently delete "${item.name}"? This cannot be undone.`)) {
      await api.delete(`/files/${item._id}/permanent`);
      fetchData();
    }
  };

  // ─── Context menu ─────────────────────────────────────────────────────────
  const handleContextMenu = (e, item, itemType) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, item, itemType });
  };

  // ─── Render helpers ───────────────────────────────────────────────────────
  const renderRow = (item, itemType) => {
    const isFolder = itemType === 'folder';
    const { icon, color } = isFolder ? { icon: 'folder', color: 'text-primary' } : getFileIcon(item.mimeType);
    return (
      <tr
        key={item._id}
        className="hover:bg-surface-container-low transition-colors group cursor-pointer"
        onDoubleClick={() => isFolder ? openFolder(item) : setPreviewFile(item)}
        onContextMenu={(e) => handleContextMenu(e, item, itemType)}
      >
        <td className="p-md flex items-center gap-md">
          <span
            className={`material-symbols-outlined text-2xl ${color}`}
            style={isFolder ? { fontVariationSettings: "'FILL' 1" } : {}}
          >
            {icon}
          </span>
          <span className={`font-medium truncate max-w-xs ${item.starred ? 'text-on-surface' : ''}`}>
            {item.name}
          </span>
          {item.starred && <span className="material-symbols-outlined text-sm text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>}
        </td>
        <td className="p-md text-on-surface-variant">{isFolder ? 'Folder' : item.mimeType}</td>
        <td className="p-md text-on-surface-variant">{isFolder ? '--' : formatSize(item.size)}</td>
        <td className="p-md text-on-surface-variant">{formatDate(item.updatedAt)}</td>
        <td className="p-md">
          <button
            onClick={(e) => { e.stopPropagation(); e.clientX = window.innerWidth - 270; handleContextMenu(e, item, itemType); }}
            className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-on-surface transition-opacity p-1 rounded-full hover:bg-surface-variant"
          >
            <span className="material-symbols-outlined">more_vert</span>
          </button>
        </td>
      </tr>
    );
  };

  // ─── JSX ──────────────────────────────────────────────────────────────────
  return (
    <main className="flex w-full h-[calc(100vh-4rem)] p-lg gap-lg">
      {/* Sidebar */}
      <aside className="w-64 bg-surface-container-lowest rounded-xl border border-surface-variant flex flex-col overflow-hidden shadow-[0_4px_16px_rgba(0,0,0,0.02)] shrink-0">
        <div className="p-md border-b border-surface-variant font-label-md text-label-md font-semibold text-on-surface">
          Files
        </div>
        <div className="flex-1 overflow-y-auto p-sm">
          <ul className="flex flex-col gap-xs">
            <li>
              <SidebarItem icon="folder" label="My Files" active={section === 'my-files'} onClick={() => { setSection('my-files'); setCurrentFolderId(null); }} />
            </li>
            <li>
              <SidebarItem icon="group" label="Shared with Me" active={section === 'shared'} onClick={() => setSection('shared')} />
            </li>
            <li>
              <SidebarItem icon="schedule" label="Recent" active={section === 'recent'} onClick={() => setSection('recent')} />
            </li>
            <li>
              <SidebarItem icon="star" label="Starred" active={section === 'starred'} onClick={() => setSection('starred')} />
            </li>
            <li>
              <SidebarItem icon="delete" label="Trash" active={section === 'trash'} onClick={() => setSection('trash')} />
            </li>
          </ul>
        </div>
      </aside>

      {/* Main Panel */}
      <UploadZone onFiles={uploadFiles}>
        <section className="flex-1 bg-surface-container-lowest rounded-xl border border-surface-variant flex flex-col overflow-hidden shadow-[0_4px_16px_rgba(0,0,0,0.02)]">
          {/* Action Bar */}
          <div className="p-md border-b border-surface-variant flex justify-between items-center bg-surface-bright shrink-0">
            <h2 className="font-h3 text-h3 text-on-surface font-semibold flex items-center gap-sm">
              <span className="material-symbols-outlined text-primary text-2xl">
                {section === 'starred' ? 'star' : section === 'trash' ? 'delete' : section === 'shared' ? 'group' : section === 'recent' ? 'schedule' : 'folder'}
              </span>
              {section === 'my-files' ? (breadcrumb.length ? breadcrumb[breadcrumb.length - 1].name : 'My Files')
                : section === 'starred' ? 'Starred' : section === 'trash' ? 'Trash' : section === 'shared' ? 'Shared with Me' : 'Recent'}
            </h2>

            {section === 'my-files' && (
              <div className="flex gap-md">
                <button
                  onClick={() => setShowNewFolder(true)}
                  className="flex items-center gap-sm px-md py-2 bg-surface-container text-on-surface rounded-lg font-label-md hover:bg-surface-variant transition-colors shadow-sm"
                >
                  <span className="material-symbols-outlined text-sm">create_new_folder</span>
                  New Folder
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-sm px-md py-2 bg-primary text-on-primary rounded-lg font-label-md hover:bg-primary/90 transition-colors shadow-sm"
                >
                  <span className="material-symbols-outlined text-sm">upload</span>
                  Upload
                </button>
                <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(e) => uploadFiles(Array.from(e.target.files))} />
              </div>
            )}
          </div>

          {/* New Folder inline form */}
          {showNewFolder && (
            <form onSubmit={handleCreateFolder} className="flex items-center gap-3 px-md py-sm border-b border-surface-variant bg-surface-container shrink-0">
              <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>folder</span>
              <input
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name"
                className="flex-1 border border-outline-variant rounded-lg px-3 py-1 text-sm bg-surface text-on-surface focus:outline-none focus:border-primary"
              />
              <button type="submit" className="px-3 py-1 bg-primary text-on-primary rounded-lg text-sm font-medium">Create</button>
              <button type="button" onClick={() => { setShowNewFolder(false); setNewFolderName(''); }} className="text-outline hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </form>
          )}

          {/* Breadcrumb & view toggle */}
          <div className="px-lg py-sm border-b border-surface-variant flex justify-between items-center bg-surface-container-lowest shrink-0">
            <BreadcrumbNav breadcrumb={breadcrumb} onNavigate={navigateToBreadcrumb} />
            <div className="flex gap-sm">
              <button onClick={() => setView('grid')} className={`p-1 rounded transition-colors ${view === 'grid' ? 'text-primary bg-primary-fixed' : 'text-on-surface-variant hover:bg-surface-container'}`}>
                <span className="material-symbols-outlined">grid_view</span>
              </button>
              <button onClick={() => setView('list')} className={`p-1 rounded transition-colors ${view === 'list' ? 'text-primary bg-primary-fixed' : 'text-on-surface-variant hover:bg-surface-container'}`}>
                <span className="material-symbols-outlined">view_list</span>
              </button>
            </div>
          </div>

          {/* File content area */}
          <div className="flex-1 overflow-auto">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent"></div>
              </div>
            ) : folders.length === 0 && files.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-on-surface-variant gap-3">
                <span className="material-symbols-outlined text-5xl text-outline">folder_open</span>
                <p className="font-body-md">
                  {section === 'trash' ? 'Trash is empty' : section === 'starred' ? 'No starred files' : section === 'recent' ? 'No recent files' : 'This folder is empty'}
                </p>
                {section === 'my-files' && <p className="text-sm text-outline">Drag & drop files here or click Upload</p>}
              </div>
            ) : view === 'list' ? (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-surface-container-lowest z-10 border-b border-surface-variant">
                  <tr className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                    <th className="p-md font-medium w-1/2">Name</th>
                    <th className="p-md font-medium w-1/6">Type</th>
                    <th className="p-md font-medium w-1/6">Size</th>
                    <th className="p-md font-medium w-1/6">Modified</th>
                    <th className="p-md font-medium w-12"></th>
                  </tr>
                </thead>
                <tbody className="font-body-md text-body-md text-on-surface divide-y divide-surface-variant">
                  {folders.map(f => renderRow(f, 'folder'))}
                  {files.map(f => renderRow(f, 'file'))}
                </tbody>
              </table>
            ) : (
              // Grid view
              <div className="p-lg grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-md">
                {folders.map(f => {
                  const { icon, color } = { icon: 'folder', color: 'text-primary' };
                  return (
                    <div
                      key={f._id}
                      className="flex flex-col items-center p-4 rounded-xl hover:bg-surface-container-low cursor-pointer group transition-colors"
                      onDoubleClick={() => openFolder(f)}
                      onContextMenu={(e) => handleContextMenu(e, f, 'folder')}
                    >
                      <span className="material-symbols-outlined text-5xl text-primary mb-2" style={{ fontVariationSettings: "'FILL' 1" }}>folder</span>
                      <p className="font-label-sm text-on-surface text-center truncate w-full">{f.name}</p>
                    </div>
                  );
                })}
                {files.map(f => {
                  const { icon, color } = getFileIcon(f.mimeType);
                  return (
                    <div
                      key={f._id}
                      className="flex flex-col items-center p-4 rounded-xl hover:bg-surface-container-low cursor-pointer group transition-colors"
                      onDoubleClick={() => setPreviewFile(f)}
                      onContextMenu={(e) => handleContextMenu(e, f, 'file')}
                    >
                      <span className={`material-symbols-outlined text-5xl ${color} mb-2`}>{icon}</span>
                      <p className="font-label-sm text-on-surface text-center truncate w-full">{f.name}</p>
                      <p className="text-xs text-outline mt-1">{formatSize(f.size)}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </UploadZone>

      {/* Modals & overlays */}
      {contextMenu && (
        <ContextMenu
          {...contextMenu}
          onClose={() => setContextMenu(null)}
          onRename={(item, type) => setRenameTarget({ item, itemType: type })}
          onDelete={handleDelete}
          onStar={handleStar}
          onDownload={handleDownload}
          onShare={(item, type) => setShareTarget({ item, itemType: type })}
          onRestore={handleRestore}
          onPermanentDelete={handlePermanentDelete}
        />
      )}

      {renameTarget && (
        <RenameModal
          item={renameTarget.item}
          itemType={renameTarget.itemType}
          onConfirm={handleRenameConfirm}
          onClose={() => setRenameTarget(null)}
        />
      )}

      {shareTarget && (
        <ShareModal
          item={shareTarget.item}
          itemType={shareTarget.itemType}
          onClose={() => setShareTarget(null)}
        />
      )}

      {previewFile && (
        <PreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
      )}

      {uploadProgress && (
        <UploadProgressBar progress={uploadProgress.progress} fileName={uploadProgress.fileName} />
      )}
    </main>
  );
};

export default Document;
