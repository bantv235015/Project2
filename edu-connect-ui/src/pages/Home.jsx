import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

const API_ORIGIN = api.defaults.baseURL?.replace(/\/api\/?$/, '') || 'http://localhost:5000';

const CONTACT_GROUPS = [
  { key: 'teacher', label: 'Teachers' },
  { key: 'student', label: 'Students' },
  { key: 'parent', label: 'Parents' }
];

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

const getRoleLabel = (role) => {
  switch (role) {
    case 'teacher':
      return 'Teacher';
    case 'student':
      return 'Student';
    case 'parent':
      return 'Parent';
    default:
      return 'Member';
  }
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

const getPostAttachments = (post) => {
  if (Array.isArray(post.attachments) && post.attachments.length > 0) {
    return post.attachments;
  }

  if (post.fileUrl) {
    return [{
      name: 'Attached file',
      url: post.fileUrl,
      type: 'file'
    }];
  }

  return [];
};

const Avatar = ({ person, className = 'w-10 h-10', textClassName = 'text-sm' }) => {
  const avatarUrl = resolveAssetUrl(person?.avatar);

  if (avatarUrl) {
    return (
      <img
        alt={person?.name || 'User avatar'}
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

const Home = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedAttachments, setSelectedAttachments] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [isLoadingContacts, setIsLoadingContacts] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [feedError, setFeedError] = useState('');
  const [contactsError, setContactsError] = useState('');

  useEffect(() => {
    if (!user?._id) return undefined;

    let isActive = true;

    const loadHomeData = async () => {
      setIsLoadingPosts(true);
      setIsLoadingContacts(true);
      setFeedError('');
      setContactsError('');

      try {
        const [postsResponse, profileResponse] = await Promise.all([
          api.get('/posts'),
          api.get('/users/profile')
        ]);

        if (!isActive) return;

        setPosts(Array.isArray(postsResponse.data) ? postsResponse.data : []);
        setProfile(profileResponse.data);
      } catch (error) {
        if (!isActive) return;
        setFeedError(error.response?.data?.message || 'Could not load the home feed.');
        setContactsError(error.response?.data?.message || 'Could not load contacts.');
      } finally {
        if (isActive) {
          setIsLoadingPosts(false);
          setIsLoadingContacts(false);
        }
      }
    };

    loadHomeData();

    return () => {
      isActive = false;
    };
  }, [user?._id]);

  const contacts = useMemo(() => (
    Array.isArray(profile?.friends)
      ? profile.friends
      : Array.isArray(user?.friends)
        ? user.friends
        : []
  ), [profile?.friends, user?.friends]);

  const groupedContacts = useMemo(() => {
    const knownRoles = CONTACT_GROUPS.map((group) => group.key);
    const groups = CONTACT_GROUPS.map((group) => ({
      ...group,
      contacts: contacts.filter((contact) => contact.role === group.key)
    }));

    const otherContacts = contacts.filter((contact) => !knownRoles.includes(contact.role));
    if (otherContacts.length > 0) {
      groups.push({ key: 'other', label: 'Other Friends', contacts: otherContacts });
    }

    return groups;
  }, [contacts]);

  const handleSelectAttachments = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    const nextAttachments = files.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
      file
    }));

    setSelectedAttachments((current) => [...current, ...nextAttachments]);
    event.target.value = '';
  };

  const handleRemoveAttachment = (id) => {
    setSelectedAttachments((current) => current.filter((attachment) => attachment.id !== id));
  };

  const handleSubmitPost = async (event) => {
    event.preventDefault();
    setFeedError('');

    if (!title.trim() && !content.trim() && selectedAttachments.length === 0) {
      setFeedError('Add a title, content, or attachment before posting.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('content', content.trim());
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
    } catch (error) {
      setFeedError(error.response?.data?.message || 'Could not publish this post.');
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
    } catch (error) {
      setFeedError(error.response?.data?.message || 'Could not update the like.');
    }
  };

  const handleOpenChat = async (contact) => {
    setContactsError('');

    try {
      const { data } = await api.post('/chat/conversations', { userId: contact._id });
      navigate('/chat', { state: { activeConversation: data } });
    } catch (error) {
      setContactsError(error.response?.data?.message || 'Could not open this conversation.');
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
    const attachments = getPostAttachments(post);

    return (
      <article key={post._id} className="bg-surface-container-lowest rounded-xl p-lg shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] border border-surface-container-highest/50">
        <div className="flex items-start justify-between gap-md mb-md">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar person={author} />
            <div className="min-w-0">
              <p className="font-label-md text-on-surface truncate">{author.name || 'Unknown user'}</p>
              <p className="font-label-sm text-on-surface-variant">
                {getRoleLabel(author.role)} {post.createdAt ? `- ${formatTimeAgo(post.createdAt)}` : ''}
                {post.groupId?.name ? ` - ${post.groupId.name}` : ''}
              </p>
            </div>
          </div>
          <button className="text-on-surface-variant hover:text-primary transition-colors p-1" type="button">
            <span className="material-symbols-outlined">more_horiz</span>
          </button>
        </div>

        <h2 className="font-h3 text-h3 text-on-surface mb-sm break-words">{post.title}</h2>
        {post.content ? (
          <p className="font-body-md text-on-surface whitespace-pre-wrap break-words">{post.content}</p>
        ) : null}

        {renderAttachmentList(attachments)}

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

  return (
    <div className="max-w-[1280px] mx-auto p-gutter md:p-xl w-full">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-md mb-xl">
        <div>
          <h1 className="font-h1 text-h1 text-on-surface mb-xs flex items-center gap-3">
            Home Feed
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">Stay updated with your classes, teachers, and peers.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
        <div className="lg:col-span-2 flex flex-col gap-lg">
          <section className="bg-surface-container-lowest rounded-xl p-lg shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] border border-surface-container-highest/50">
            <form onSubmit={handleSubmitPost} className="flex gap-md">
              <Avatar person={profile || user} />
              <div className="flex-1 min-w-0">
                <input
                  className="w-full bg-surface-container-low border-none rounded-lg px-3 py-2 font-label-md text-on-surface placeholder-on-surface-variant focus:ring-1 focus:ring-primary outline-none mb-2"
                  placeholder="Post title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
                <textarea
                  className="w-full bg-surface-container-low border-none rounded-lg p-3 font-body-md text-on-surface placeholder-on-surface-variant resize-none focus:ring-1 focus:ring-primary outline-none"
                  placeholder="Share an update, ask a question..."
                  rows={4}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                />

                {selectedAttachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedAttachments.map(({ id, file }) => (
                      <span key={id} className="inline-flex max-w-full items-center gap-2 rounded-lg bg-primary-fixed text-on-primary-fixed px-3 py-1.5 font-label-sm">
                        <span className="material-symbols-outlined text-[18px]">
                          {file.type.startsWith('image/') ? 'image' : 'description'}
                        </span>
                        <span className="truncate max-w-[220px]">{file.name}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(id)}
                          className="text-on-primary-fixed-variant hover:text-error"
                          aria-label={`Remove ${file.name}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {feedError ? (
                  <p className="mt-3 font-label-md text-error">{feedError}</p>
                ) : null}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-3 border-t border-surface-container-high pt-3">
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      className="hidden"
                      type="file"
                      multiple
                      onChange={handleSelectAttachments}
                    />
                    <input
                      ref={imageInputRef}
                      className="hidden"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleSelectAttachments}
                    />
                    <button
                      className="text-on-surface-variant hover:text-primary transition-colors p-2 rounded-full hover:bg-surface-container"
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Attach files"
                    >
                      <span className="material-symbols-outlined">attach_file</span>
                    </button>
                    <button
                      className="text-on-surface-variant hover:text-primary transition-colors p-2 rounded-full hover:bg-surface-container"
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      aria-label="Attach images"
                    >
                      <span className="material-symbols-outlined">image</span>
                    </button>
                  </div>
                  <button
                    className="bg-primary text-on-primary px-6 py-2 rounded-lg font-label-md hover:bg-primary-fixed-variant transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                    type="submit"
                    disabled={isPosting}
                  >
                    {isPosting ? 'Posting...' : 'Post'}
                  </button>
                </div>
              </div>
            </form>
          </section>

          {isLoadingPosts ? (
            <section className="bg-surface-container-lowest rounded-xl p-lg border border-surface-container-highest/50 text-center text-on-surface-variant font-label-md">
              Loading posts...
            </section>
          ) : posts.length > 0 ? (
            posts.map(renderPost)
          ) : (
            <section className="bg-surface-container-lowest rounded-xl p-lg border border-surface-container-highest/50 text-center">
              <span className="material-symbols-outlined text-4xl text-outline mb-2">post_add</span>
              <p className="font-label-md text-on-surface">No posts yet</p>
              <p className="font-body-md text-on-surface-variant">Share the first update with your network.</p>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-lg">
          <section className="bg-surface-container-lowest rounded-xl p-lg shadow-[0_4px_16px_-4px_rgba(0,93,167,0.05)] border border-surface-container-highest/50 flex flex-col h-full sticky top-24">
            <h2 className="font-h3 text-h3 text-on-surface mb-md flex items-center gap-2">
              <span className="material-symbols-outlined">contacts</span>
              Contacts
            </h2>

            {contactsError ? (
              <p className="mb-md font-label-md text-error">{contactsError}</p>
            ) : null}

            {isLoadingContacts ? (
              <p className="font-label-md text-on-surface-variant">Loading contacts...</p>
            ) : contacts.length === 0 ? (
              <div className="rounded-lg bg-surface-container-low p-md text-center">
                <span className="material-symbols-outlined text-4xl text-outline mb-2">group_add</span>
                <p className="font-label-md text-on-surface">No friends yet</p>
                <button
                  type="button"
                  onClick={() => navigate('/network')}
                  className="mt-3 text-primary font-label-md hover:underline"
                >
                  Discover people
                </button>
              </div>
            ) : (
              groupedContacts.map((group) => (
                group.contacts.length > 0 ? (
                  <div className="mb-6 last:mb-0" key={group.key}>
                    <h3 className="font-label-sm text-outline uppercase tracking-wider mb-3">{group.label}</h3>
                    <ul className="flex flex-col gap-3">
                      {group.contacts.map((contact) => (
                        <li
                          className="flex items-center justify-between group hover:bg-surface-container-low p-1.5 -mx-1.5 rounded-lg transition-colors"
                          key={contact._id}
                        >
                          <button
                            type="button"
                            onClick={() => navigate(`/profile/${contact._id}`)}
                            className="flex items-center gap-3 min-w-0 text-left"
                          >
                            <div className="relative shrink-0">
                              <Avatar person={contact} className="w-8 h-8" textClassName="text-xs" />
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white"></span>
                            </div>
                            <span className="font-label-md text-on-surface truncate">{contact.name}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenChat(contact)}
                            className="text-outline-variant group-hover:text-primary text-sm opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all p-1 rounded-full hover:bg-surface-container"
                            aria-label={`Chat with ${contact.name}`}
                          >
                            <span className="material-symbols-outlined text-[20px]">chat</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null
              ))
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};

export default Home;
