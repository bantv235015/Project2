import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

const API_ORIGIN = api.defaults.baseURL?.replace(/\/api\/?$/, '') || 'http://localhost:5000';

const resolveAssetUrl = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('');
};

const formatTimeAgo = (dateValue) => {
  const date = new Date(dateValue);
  const diff = Date.now() - date.getTime();
  if (Number.isNaN(diff)) return '';

  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return 'Just now';
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;

  return date.toLocaleDateString();
};

const formatSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
};

const isImageAttachment = (attachment) => (
  attachment?.type === 'image' || attachment?.mimeType?.startsWith('image/')
);

const Avatar = ({ person, className = 'w-10 h-10', textClassName = 'text-sm' }) => {
  const avatarUrl = resolveAssetUrl(person?.avatar);

  if (avatarUrl) {
    return (
      <img
        alt={person?.name || 'Avatar'}
        className={`${className} rounded-full object-cover border border-surface-container`}
        src={avatarUrl}
      />
    );
  }

  return (
    <div className={`${className} rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-bold ${textClassName}`}>
      {getInitials(person?.name)}
    </div>
  );
};

const getPostAttachments = (post) => {
  if (Array.isArray(post.attachments) && post.attachments.length > 0) return post.attachments;
  if (post.fileUrl) return [{ name: 'Attached file', url: post.fileUrl, type: 'file' }];
  return [];
};

const Group = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const [groups, setGroups] = useState([]);
  const [group, setGroup] = useState(null);
  const [posts, setPosts] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedAttachments, setSelectedAttachments] = useState([]);
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;
    setError('');
    setMessage('');

    const loadData = async () => {
      setIsLoading(true);
      try {
        if (!id) {
          const { data } = await api.get('/groups');
          if (!isActive) return;
          setGroups(Array.isArray(data) ? data : []);
          setGroup(null);
          setPosts([]);
          return;
        }

        const [groupResponse, postsResponse] = await Promise.all([
          api.get(`/groups/${id}`),
          api.get(`/posts?groupId=${id}`)
        ]);

        if (!isActive) return;
        setGroup(groupResponse.data);
        setPosts(Array.isArray(postsResponse.data) ? postsResponse.data : []);
      } catch (err) {
        if (!isActive) return;
        setError(err.response?.data?.message || 'Could not load this group.');
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    loadData();

    return () => {
      isActive = false;
    };
  }, [id]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setUsers([]);
      return undefined;
    }

    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(`/users/search?q=${encodeURIComponent(query.trim())}`);
        setUsers(data);
      } catch {
        setUsers([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const memberIds = useMemo(() => (
    new Set((group?.members || []).map((member) => member._id || member))
  ), [group?.members]);

  const selectableUsers = useMemo(() => (
    users.filter((candidate) => !memberIds.has(candidate._id))
  ), [users, memberIds]);

  const handleSelectAttachments = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    setSelectedAttachments((current) => [
      ...current,
      ...files.map((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
        file
      }))
    ]);
    event.target.value = '';
  };

  const handleSubmitPost = async (event) => {
    event.preventDefault();
    setError('');

    if (!id) return;
    if (!title.trim() && !content.trim() && selectedAttachments.length === 0) {
      setError('Add a title, content, or attachment before posting.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('content', content.trim());
    formData.append('groupId', id);
    selectedAttachments.forEach(({ file }) => {
      formData.append('attachments', file);
    });

    setIsPosting(true);

    try {
      const { data } = await api.post('/posts', formData);
      setPosts((current) => [data, ...current]);
      setTitle('');
      setContent('');
      setSelectedAttachments([]);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not publish this post.');
    } finally {
      setIsPosting(false);
    }
  };

  const handleToggleLike = async (postId) => {
    try {
      const { data } = await api.post(`/posts/${postId}/like`);
      setPosts((current) => current.map((post) => (
        post._id === postId ? { ...post, likes: data.likes } : post
      )));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update the like.');
    }
  };

  const handleAddMember = async (userId) => {
    setMessage('');
    setError('');

    try {
      const { data } = await api.post(`/groups/${id}/members`, { userId });
      setGroup(data);
      setQuery('');
      setUsers([]);
      setMessage('Member added.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add this member.');
    }
  };

  const renderAttachmentList = (attachments) => {
    if (attachments.length === 0) return null;

    const images = attachments.filter(isImageAttachment);
    const files = attachments.filter((attachment) => !isImageAttachment(attachment));

    return (
      <div className="mt-md flex flex-col gap-md">
        {images.length > 0 && (
          <div className={`grid gap-2 ${images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {images.map((attachment) => (
              <a
                key={attachment._id || attachment.url}
                href={resolveAssetUrl(attachment.url)}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg overflow-hidden border border-surface-container-high bg-surface-container-low block"
              >
                <img
                  alt={attachment.name || 'Post attachment'}
                  className="w-full h-56 object-cover"
                  src={resolveAssetUrl(attachment.url)}
                />
              </a>
            ))}
          </div>
        )}

        {files.length > 0 && (
          <div className="flex flex-col gap-2">
            {files.map((attachment) => (
              <a
                key={attachment._id || attachment.url}
                href={resolveAssetUrl(attachment.url)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-lg border border-surface-container-high bg-surface-container-low px-3 py-2 hover:border-primary transition-colors"
              >
                <span className="material-symbols-outlined text-primary">description</span>
                <span className="flex-1 min-w-0">
                  <span className="block font-label-md text-on-surface truncate">{attachment.name || 'Attached file'}</span>
                  {attachment.size ? (
                    <span className="block font-label-sm text-on-surface-variant">{formatSize(attachment.size)}</span>
                  ) : null}
                </span>
                <span className="material-symbols-outlined text-on-surface-variant">open_in_new</span>
              </a>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderPost = (post) => {
    const author = post.authorId || {};
    const likes = Array.isArray(post.likes) ? post.likes : [];
    const hasLiked = likes.some((likedUser) => {
      const likedUserId = typeof likedUser === 'string' ? likedUser : likedUser?._id;
      return likedUserId === user?._id;
    });

    return (
      <article key={post._id} className="bg-surface-container-lowest rounded-xl p-lg shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] border border-surface-container-highest/50">
        <div className="flex items-start justify-between gap-md mb-md">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar person={author} />
            <div className="min-w-0">
              <p className="font-label-md text-on-surface truncate">{author.name || 'Unknown user'}</p>
              <p className="font-label-sm text-on-surface-variant">{post.createdAt ? formatTimeAgo(post.createdAt) : ''}</p>
            </div>
          </div>
        </div>

        <h2 className="font-h3 text-h3 text-on-surface mb-sm break-words">{post.title}</h2>
        {post.content ? (
          <p className="font-body-md text-on-surface whitespace-pre-wrap break-words">{post.content}</p>
        ) : null}

        {renderAttachmentList(getPostAttachments(post))}

        <div className="flex items-center gap-4 mt-md pt-3 border-t border-surface-container-high text-on-surface-variant">
          <button
            className={`flex items-center gap-2 transition-colors font-label-md ${hasLiked ? 'text-primary' : 'hover:text-primary'}`}
            onClick={() => handleToggleLike(post._id)}
            type="button"
          >
            <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: hasLiked ? "'FILL' 1" : "'FILL' 0" }}>
              favorite
            </span>
            {likes.length}
          </button>
          <div className="flex items-center gap-2 font-label-md">
            <span className="material-symbols-outlined text-lg">chat_bubble</span>
            {(post.comments?.length || 0)} Comments
          </div>
        </div>
      </article>
    );
  };

  if (!id) {
    return (
      <div className="max-w-[1120px] mx-auto p-gutter md:p-xl w-full">
        <div className="mb-xl">
          <h1 className="font-h1 text-h1 text-on-surface mb-xs">Groups</h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">Choose a group to see its private feed.</p>
        </div>

        {isLoading ? (
          <section className="bg-surface-container-lowest rounded-xl p-lg border border-surface-container-highest/50 text-center text-on-surface-variant font-label-md">
            Loading groups...
          </section>
        ) : groups.length === 0 ? (
          <section className="bg-surface-container-lowest rounded-xl p-xl border border-surface-container-highest/50 text-center">
            <span className="material-symbols-outlined text-5xl text-outline mb-2">groups</span>
            <p className="font-label-md text-on-surface">No groups yet</p>
          </section>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-lg">
            {groups.map((item) => (
              <Link
                key={item._id}
                to={`/groups/${item._id}`}
                className="bg-surface-container-lowest rounded-xl overflow-hidden border border-surface-container-highest/50 shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] hover:border-primary transition-colors"
              >
                <div className="h-28 bg-surface-container-high">
                  {item.coverImage ? (
                    <img alt="" src={resolveAssetUrl(item.coverImage)} className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <div className="p-lg flex items-center gap-3">
                  <Avatar person={{ name: item.name, avatar: item.avatar }} className="w-12 h-12" />
                  <div className="min-w-0">
                    <h2 className="font-h3 text-h3 text-on-surface truncate">{item.name}</h2>
                    <p className="font-label-sm text-on-surface-variant">{item.members?.length || 0} members</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-[1120px] mx-auto p-gutter md:p-xl w-full">
        <section className="bg-surface-container-lowest rounded-xl p-lg border border-surface-container-highest/50 text-center text-on-surface-variant font-label-md">
          Loading group...
        </section>
      </div>
    );
  }

  if (error && !group) {
    return (
      <div className="max-w-[1120px] mx-auto p-gutter md:p-xl w-full">
        <section className="bg-surface-container-lowest rounded-xl p-lg border border-surface-container-highest/50 text-center">
          <p className="font-label-md text-error">{error}</p>
          <button type="button" onClick={() => navigate('/groups')} className="mt-3 text-primary font-label-md hover:underline">
            Back to groups
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto p-gutter md:p-xl w-full">
      <section className="bg-surface-container-lowest rounded-xl overflow-hidden border border-surface-container-highest/50 shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] mb-xl">
        <div className="h-48 md:h-64 bg-surface-container-high">
          {group?.coverImage ? (
            <img alt="" src={resolveAssetUrl(group.coverImage)} className="w-full h-full object-cover" />
          ) : null}
        </div>
        <div className="p-lg md:p-xl flex flex-col md:flex-row md:items-end gap-md justify-between">
          <div className="flex items-end gap-md min-w-0">
            <Avatar person={{ name: group?.name, avatar: group?.avatar }} className="w-20 h-20" textClassName="text-2xl" />
            <div className="min-w-0 pb-1">
              <h1 className="font-h1 text-h1 text-on-surface truncate">{group?.name}</h1>
              <p className="font-body-md text-on-surface-variant">{group?.members?.length || 0} members</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
        <div className="lg:col-span-2 flex flex-col gap-lg">
          <section className="bg-surface-container-lowest rounded-xl p-lg shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] border border-surface-container-highest/50">
            <form onSubmit={handleSubmitPost} className="flex gap-md">
              <Avatar person={user} />
              <div className="flex-1 min-w-0">
                <input
                  className="w-full bg-surface-container-low border-none rounded-lg px-3 py-2 font-label-md text-on-surface placeholder-on-surface-variant focus:ring-1 focus:ring-primary outline-none mb-2"
                  placeholder="Post title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
                <textarea
                  className="w-full bg-surface-container-low border-none rounded-lg p-3 font-body-md text-on-surface placeholder-on-surface-variant resize-none focus:ring-1 focus:ring-primary outline-none"
                  placeholder="Share with this group..."
                  rows={4}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                />

                {selectedAttachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedAttachments.map(({ id: attachmentId, file }) => (
                      <span key={attachmentId} className="inline-flex max-w-full items-center gap-2 rounded-lg bg-primary-fixed text-on-primary-fixed px-3 py-1.5 font-label-sm">
                        <span className="material-symbols-outlined text-[18px]">{file.type.startsWith('image/') ? 'image' : 'description'}</span>
                        <span className="truncate max-w-[220px]">{file.name}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedAttachments((current) => current.filter((attachment) => attachment.id !== attachmentId))}
                          className="text-on-primary-fixed-variant hover:text-error"
                          aria-label={`Remove ${file.name}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {error ? <p className="mt-3 font-label-md text-error">{error}</p> : null}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-3 border-t border-surface-container-high pt-3">
                  <div className="flex items-center gap-2">
                    <input ref={fileInputRef} className="hidden" type="file" multiple onChange={handleSelectAttachments} />
                    <input ref={imageInputRef} className="hidden" type="file" accept="image/*" multiple onChange={handleSelectAttachments} />
                    <button className="text-on-surface-variant hover:text-primary transition-colors p-2 rounded-full hover:bg-surface-container" type="button" onClick={() => fileInputRef.current?.click()} aria-label="Attach files">
                      <span className="material-symbols-outlined">attach_file</span>
                    </button>
                    <button className="text-on-surface-variant hover:text-primary transition-colors p-2 rounded-full hover:bg-surface-container" type="button" onClick={() => imageInputRef.current?.click()} aria-label="Attach images">
                      <span className="material-symbols-outlined">image</span>
                    </button>
                  </div>
                  <button className="bg-primary text-on-primary px-6 py-2 rounded-lg font-label-md hover:bg-primary-fixed-variant transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed" type="submit" disabled={isPosting}>
                    {isPosting ? 'Posting...' : 'Post'}
                  </button>
                </div>
              </div>
            </form>
          </section>

          {posts.length > 0 ? (
            posts.map(renderPost)
          ) : (
            <section className="bg-surface-container-lowest rounded-xl p-lg border border-surface-container-highest/50 text-center">
              <span className="material-symbols-outlined text-4xl text-outline mb-2">post_add</span>
              <p className="font-label-md text-on-surface">No posts in this group yet</p>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-lg">
          <section className="bg-surface-container-lowest rounded-xl p-lg shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] border border-surface-container-highest/50 sticky top-24">
            <h2 className="font-h3 text-h3 text-on-surface mb-md flex items-center gap-2">
              <span className="material-symbols-outlined">group_add</span>
              Members
            </h2>

            <div className="mb-md">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Add member by name or email"
                className="w-full border border-outline-variant rounded-lg px-3 py-2 bg-surface text-on-surface focus:outline-none focus:border-primary"
              />
              {selectableUsers.length > 0 ? (
                <ul className="mt-2 border border-outline-variant rounded-lg overflow-hidden divide-y divide-outline-variant">
                  {selectableUsers.map((candidate) => (
                    <li key={candidate._id} className="flex items-center gap-3 p-2 hover:bg-surface-container">
                      <Avatar person={candidate} className="w-8 h-8" textClassName="text-xs" />
                      <span className="flex-1 min-w-0 font-label-md text-on-surface truncate">{candidate.name}</span>
                      <button type="button" onClick={() => handleAddMember(candidate._id)} className="px-3 py-1 bg-primary text-on-primary rounded-lg text-xs font-medium">
                        Add
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {message ? <p className="mt-2 font-label-sm text-secondary">{message}</p> : null}
            </div>

            <ul className="flex flex-col gap-3">
              {(group?.members || []).map((member) => (
                <li className="flex items-center gap-3" key={member._id || member}>
                  <Avatar person={member} className="w-8 h-8" textClassName="text-xs" />
                  <span className="font-label-md text-on-surface truncate">{member.name || 'Member'}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
};

export default Group;
