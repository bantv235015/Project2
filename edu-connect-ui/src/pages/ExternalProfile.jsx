import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';

const ExternalProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState(null);
  const [friendStatus, setFriendStatus] = useState('none');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!id) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get(`/users/profile/${id}`);
        setProfileData(data.user);
        setFriendStatus(data.friendStatus);
      } catch (error) {
        console.error('Error fetching profile:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [id]);

  const handleConnect = async () => {
    try {
      if (friendStatus === 'none') {
        await api.post('/users/friends/request', { receiverId: id });
        setFriendStatus('pending_sent');
      }
    } catch (error) {
      console.error('Error with friend action:', error);
    }
  };

  const handleStartChat = async () => {
    try {
      const { data } = await api.post('/chat/conversations', { userId: id });
      navigate('/chat', { state: { activeConversation: data } });
    } catch (error) {
      console.error('Error creating conversation:', error);
    }
  };

  if (loading) return <div className="p-xl text-center font-body-lg text-on-surface">Đang tải thông tin...</div>;
  if (!profileData && id) return <div className="p-xl text-center font-body-lg text-error">Người dùng không tồn tại</div>;

  // Fallback static data if no ID is provided (legacy Ext. Profile direct navigation)
  const displayData = profileData || {
    name: "Prof. Michael Davis",
    email: "michael.davis@stanford.edu",
    role: "Professor",
    bio: "Passionate about teaching algorithms, artificial intelligence, and building scalable systems. Always looking to connect with curious minds and collaborate on research.",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuAPlCVSjcXAcuYkJBVzDjFlJ-5sdKxyPZCtgxij7j7qnN1SkhRIxbrIF8C7Auv35RsNdm9bos6ENkVbCyGvKWKrjza2N8UALE2PquX1zovDoX15pGP2BERv46Fl6ScsufCJowkcDgMu0U0FPOefACUpTdKJz5LTWvmHqUc3AuDh7MAX2yFipBfa6CQ6r-21HBUNeNeWakMfWygISsQrB7eykBSVDvCqKozZN8_r1VIekeTjBctsVloGuTJy8bXz-jItiecd5hRVzEo",
    friends: []
  };

  return (
    <div className="flex-1 p-4 md:p-xl max-w-container-max mx-auto w-full flex flex-col gap-xl">
      {/* Profile Header Section */}
      <section className="bg-surface-container-lowest rounded-xl p-lg md:p-xl shadow-[0_4px_16px_rgba(0,93,167,0.05)] flex flex-col md:flex-row gap-xl items-start relative border border-surface-variant">
        {/* Avatar & Status */}
        <div className="flex flex-col items-center gap-4 shrink-0">
          <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-surface-container-lowest shadow-[0_8px_24px_rgba(0,0,0,0.12)] overflow-hidden bg-surface-variant flex items-center justify-center">
            {displayData.avatar ? (
              <img alt="Portrait" className="w-full h-full object-cover" src={displayData.avatar} />
            ) : (
              <span className="material-symbols-outlined text-6xl text-outline">person</span>
            )}
          </div>
          <span className="bg-secondary/10 text-secondary px-4 py-1.5 rounded-full font-label-sm border border-secondary/20 uppercase">
            {displayData.role}
          </span>
        </div>

        {/* Info & Actions */}
        <div className="flex-1 flex flex-col gap-4">
          <div>
            <h2 className="font-h2 text-h2 text-on-surface mb-1">{displayData.name}</h2>
            <p className="font-body-md text-body-md text-on-surface-variant flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">mail</span>
              {displayData.email}
            </p>
          </div>
          
          <div className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            {displayData.bio || 'Chưa có thông tin giới thiệu.'}
          </div>
          
          {/* Action Buttons based on status */}
          {friendStatus !== 'self' && (
            <div className="mt-2 flex gap-3">
              <button 
                onClick={handleConnect}
                disabled={friendStatus === 'pending_sent' || friendStatus === 'friends'}
                className={`px-6 py-3 rounded-lg font-label-md flex items-center gap-2 transition-all active:scale-95 ${
                  friendStatus === 'friends' 
                    ? 'bg-surface-variant text-on-surface-variant shadow-sm cursor-not-allowed' 
                    : friendStatus === 'pending_sent'
                      ? 'bg-surface-variant text-on-surface-variant cursor-not-allowed'
                      : 'bg-primary text-on-primary shadow-sm hover:shadow-md'
                }`}
              >
                <span className="material-symbols-outlined">
                  {friendStatus === 'friends' ? 'check_circle' : friendStatus === 'pending_sent' ? 'hourglass_empty' : 'person_add'}
                </span>
                {friendStatus === 'friends' ? 'Đã là bạn bè' : friendStatus === 'pending_sent' ? 'Đã gửi lời mời' : 'Kết bạn'}
              </button>
              
              {/* Nút nhắn tin mới */}
              {id && (
                <button 
                  onClick={handleStartChat}
                  className="px-6 py-3 rounded-lg font-label-md flex items-center gap-2 transition-all active:scale-95 bg-secondary text-on-secondary shadow-sm hover:shadow-md"
                >
                  <span className="material-symbols-outlined">chat</span>
                  Nhắn tin
                </button>
              )}
            </div>
          )}
        </div>
        
        {/* Stats Grid */}
        <div className="w-full md:w-auto grid grid-cols-2 gap-4 md:border-l border-surface-variant md:pl-xl shrink-0">
          <div className="text-center md:text-left">
            <div className="font-h3 text-h3 text-primary mb-1">{displayData.friends?.length || 0}</div>
            <div className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Bạn bè</div>
          </div>
          <div className="text-center md:text-left">
            <div className="font-h3 text-h3 text-primary mb-1">124</div>
            <div className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Tài liệu</div>
          </div>
        </div>
      </section>

      {/* Documents Section (Bento Grid Style) - Restored UI */}
      <section className="flex flex-col gap-lg">
        <h3 className="font-h3 text-h3 text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">folder_open</span>
          Shared Documents
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
          {/* Document Card 1 */}
          <div className="bg-surface-container-lowest p-lg rounded-xl shadow-[0_4px_16px_rgba(0,0,0,0.03)] border border-surface-variant hover:shadow-[0_8px_24px_rgba(0,93,167,0.08)] transition-all flex flex-col group cursor-pointer">
            <div className="flex justify-between items-start mb-4">
              <div className="bg-primary/10 p-3 rounded-lg">
                <span className="material-symbols-outlined text-primary">picture_as_pdf</span>
              </div>
              <button className="text-on-surface-variant hover:text-primary transition-colors opacity-0 group-hover:opacity-100 p-2 rounded-full hover:bg-surface-container">
                <span className="material-symbols-outlined">download</span>
              </button>
            </div>
            <h4 className="font-label-md text-label-md text-on-surface mb-2 line-clamp-2">Introduction to Machine Learning Algorithms v2.0</h4>
            <div className="mt-auto flex items-center gap-2 pt-4">
              <span className="bg-surface-container px-2 py-1 rounded font-label-sm text-xs text-on-surface-variant">Computer Science</span>
              <span className="text-xs text-on-surface-variant ml-auto">2.4 MB</span>
            </div>
          </div>

          {/* Document Card 2 */}
          <div className="bg-surface-container-lowest p-lg rounded-xl shadow-[0_4px_16px_rgba(0,0,0,0.03)] border border-surface-variant hover:shadow-[0_8px_24px_rgba(0,93,167,0.08)] transition-all flex flex-col group cursor-pointer">
            <div className="flex justify-between items-start mb-4">
              <div className="bg-secondary/10 p-3 rounded-lg">
                <span className="material-symbols-outlined text-secondary">description</span>
              </div>
              <button className="text-on-surface-variant hover:text-primary transition-colors opacity-0 group-hover:opacity-100 p-2 rounded-full hover:bg-surface-container">
                <span className="material-symbols-outlined">download</span>
              </button>
            </div>
            <h4 className="font-label-md text-label-md text-on-surface mb-2 line-clamp-2">CS101 Fall Syllabus and Reading List</h4>
            <div className="mt-auto flex items-center gap-2 pt-4">
              <span className="bg-surface-container px-2 py-1 rounded font-label-sm text-xs text-on-surface-variant">Syllabus</span>
              <span className="text-xs text-on-surface-variant ml-auto">1.1 MB</span>
            </div>
          </div>

          {/* Document Card 3 */}
          <div className="bg-surface-container-lowest p-lg rounded-xl shadow-[0_4px_16px_rgba(0,0,0,0.03)] border border-surface-variant hover:shadow-[0_8px_24px_rgba(0,93,167,0.08)] transition-all flex flex-col group cursor-pointer">
            <div className="flex justify-between items-start mb-4">
              <div className="bg-tertiary/10 p-3 rounded-lg">
                <span className="material-symbols-outlined text-tertiary">slideshow</span>
              </div>
              <button className="text-on-surface-variant hover:text-primary transition-colors opacity-0 group-hover:opacity-100 p-2 rounded-full hover:bg-surface-container">
                <span className="material-symbols-outlined">download</span>
              </button>
            </div>
            <h4 className="font-label-md text-label-md text-on-surface mb-2 line-clamp-2">Lecture 4: Data Structures &amp; Trees Presentation</h4>
            <div className="mt-auto flex items-center gap-2 pt-4">
              <span className="bg-surface-container px-2 py-1 rounded font-label-sm text-xs text-on-surface-variant">Slides</span>
              <span className="text-xs text-on-surface-variant ml-auto">14.5 MB</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ExternalProfile;
