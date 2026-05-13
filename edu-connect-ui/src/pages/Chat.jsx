import React, { useState, useEffect, useContext, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import io from 'socket.io-client';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import VideoCall from '../components/VideoCall';

const socket = io('http://localhost:5000');

const Chat = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [conversations, setConversations] = useState([]);
  
  const [activeChat, setActiveChat] = useState(location.state?.activeConversation || { _id: 'global_room', name: 'Global Chat Room' });
  const [receiverId, setReceiverId] = useState(location.state?.activeConversation?._id || 'global_room');
  const [openMenuId, setOpenMenuId] = useState(null);
  
  const messagesEndRef = useRef(null);

  // Fetch initial conversations list
  const fetchConversations = async () => {
    try {
      const { data } = await api.get('/chat/conversations');
      setConversations(data);
    } catch (error) {
      console.error('Lỗi tải cuộc hội thoại:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchConversations();
      socket.emit('join_user', user._id); // Join personal room to receive messages from un-joined conversations
    }
  }, [user]);

  useEffect(() => {
    // Join conversation when user is ready
    if (user && receiverId) {
      socket.emit('join_conversation', receiverId);
      
      // Lấy lịch sử trò chuyện
      const fetchHistory = async () => {
        try {
          const { data } = await api.get(`/chat/messages/${receiverId}`);
          setMessages(data);
        } catch (error) {
          console.error('Lỗi khi tải lịch sử:', error);
        }
      };
      fetchHistory();
    }

    // -------------------------------------------------------
    // handleMessage: Xử lý tin nhắn realtime từ socket
    // -------------------------------------------------------
    const handleMessage = (data) => {
      // 1. Nếu đang mở đúng conversation này → thêm vào danh sách tin nhắn
      //    Kiểm tra _id để chống duplicate (server emit 2 lần: room + personal)
      if (data.conversationId === receiverId) {
        setMessages((prev) => {
          if (prev.find(m => m._id?.toString() === data._id?.toString())) return prev;
          return [...prev, data];
        });
      }

      // 2. LUÔN cập nhật sidebar conversations, không cần gọi lại API
      //    Điều này đảm bảo lastMessage và Unread indicator cập nhật ngay lập tức
      setConversations((prev) => {
        const index = prev.findIndex(c => c._id === data.conversationId);

        // Nếu conversation đã có trong list → cập nhật tại chỗ và đưa lên đầu
        if (index !== -1) {
          const updated = [...prev];
          updated[index] = {
            ...updated[index],
            lastMessage: { ...data },
            // Đánh dấu unread nếu người gửi KHÔNG phải là mình và đoạn chat này không đang mở
            unreadBy: data.conversationId !== receiverId
              ? [...new Set([...(updated[index].unreadBy || []), user._id])]
              : updated[index].unreadBy
          };
          // Bubble lên đầu danh sách (giống Messenger)
          const [conv] = updated.splice(index, 1);
          return [conv, ...updated];
        }

        // Nếu đây là conversation HOÀN TOÀN MỚI (chưa có trong sidebar) → fetch lại
        // Trường hợp hiếm gặp: ai đó nhắn cho ta lần đầu tiên
        fetchConversations();
        return prev;
      });
    };

    socket.on('receive_message', handleMessage);

    return () => {
      socket.off('receive_message', handleMessage);
    };
  }, [user, receiverId]);

  // Cuộn xuống cuối tin nhắn
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const messageData = {
      senderId: user._id,
      senderName: user.name,
      conversationId: receiverId,
      content: newMessage,
      createdAt: new Date().toISOString()
    };

    // Gửi lên server
    socket.emit('send_message', messageData);
    setNewMessage('');
  };

  const getChatName = () => {
    if (receiverId === 'global_room') return 'Global Chat Room';
    const otherUser = activeChat?.participants?.find(p => p._id !== user._id);
    return otherUser ? otherUser.name : 'Unknown Conversation';
  };

  const handleAction = async (e, convId, action) => {
    e.stopPropagation();
    try {
      await api.patch(`/chat/conversations/${convId}/action`, { action });
      setOpenMenuId(null);
      if (action === 'delete' && receiverId === convId) {
        setReceiverId('global_room');
        setActiveChat({ _id: 'global_room', name: 'Global Chat Room' });
      }
      fetchConversations();
    } catch (error) {
      console.error('Lỗi khi thực hiện hành động:', error);
    }
  };

  const selectConversation = async (conv) => {
    setReceiverId(conv._id);
    setActiveChat(conv);
    if (conv.unreadBy?.includes(user._id)) {
      await handleAction({ stopPropagation: () => {} }, conv._id, 'read');
    }
  };

  // Click outside menu handler
  useEffect(() => {
    const handleClickOutside = () => setOpenMenuId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <main className="flex w-full h-[calc(100vh-4rem)]">
      {/* Sidebar giả lập danh sách bạn bè */}
      <aside className="w-[320px] bg-surface-container-lowest border-r border-outline-variant flex flex-col h-full flex-shrink-0">
        <div className="p-md border-b border-outline-variant">
          <div className="relative flex items-center w-full">
            <span className="material-symbols-outlined absolute left-3 text-outline">search</span>
            <input className="w-full pl-10 pr-4 py-2 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary-fixed focus:outline-none transition-all text-body-md font-body-md text-on-surface" placeholder="Search conversations..." type="text" />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto chat-scroll p-sm space-y-2">
          {/* Global Room */}
          <div 
            onClick={() => { setReceiverId('global_room'); setActiveChat({ _id: 'global_room', name: 'Global Chat Room' }); }}
            className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer shadow-sm transition-colors ${receiverId === 'global_room' ? 'bg-primary-container text-on-primary-container shadow-primary/10' : 'hover:bg-surface-variant'}`}
          >
            <div className="relative w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center font-bold">
              GR
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-baseline mb-0.5">
                <span className="font-label-md text-label-md font-semibold truncate">Global Chat Room</span>
              </div>
              <p className="font-body-md text-sm opacity-90 truncate">Kênh chung cho mọi người</p>
            </div>
          </div>

          {/* Conversations from DB */}
          {conversations.map(conv => {
            const otherUser = conv.participants?.find(p => p._id !== user._id);
            const isUnread = conv.unreadBy?.includes(user._id);
            const isMuted = conv.mutedBy?.includes(user._id);

            return (
              <div 
                key={conv._id}
                onClick={() => selectConversation(conv)}
                className={`relative flex items-center gap-3 p-3 rounded-xl cursor-pointer shadow-sm transition-colors group ${receiverId === conv._id ? 'bg-primary-container text-on-primary-container shadow-primary/10' : 'hover:bg-surface-variant'}`}
              >
                <div className="relative">
                  <img src={otherUser?.avatar || 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png'} className="w-10 h-10 rounded-full object-cover" alt="avatar" />
                  {isUnread && <span className="absolute top-0 right-0 w-3 h-3 bg-primary rounded-full border-2 border-surface-container-lowest"></span>}
                </div>
                
                <div className="flex-1 min-w-0 pr-6">
                  <div className="flex items-center gap-1 mb-0.5">
                    <span className={`font-label-md text-label-md truncate ${isUnread ? 'font-bold text-on-surface' : 'font-semibold text-on-surface-variant'}`}>
                      {otherUser?.name || 'Unknown'}
                    </span>
                    {isMuted && <span className="material-symbols-outlined text-[14px] text-outline ml-auto shrink-0">notifications_off</span>}
                  </div>
                  {conv.lastMessage && (
                    <p className={`font-body-md text-sm truncate ${isUnread ? 'font-medium text-on-surface' : 'opacity-90 text-outline'}`}>
                      {conv.lastMessage.content}
                    </p>
                  )}
                </div>

                {/* 3-dots Menu Button */}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuId(openMenuId === conv._id ? null : conv._id);
                  }}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-surface text-outline hover:text-primary transition-opacity ${openMenuId === conv._id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                >
                  <span className="material-symbols-outlined text-[20px]">more_vert</span>
                </button>

                {/* Dropdown Menu */}
                {openMenuId === conv._id && (
                  <div className="absolute right-8 top-1/2 z-50 w-48 bg-surface-container-lowest rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-outline-variant py-2 flex flex-col">
                    <button 
                      onClick={(e) => handleAction(e, conv._id, isUnread ? 'read' : 'unread')}
                      className="px-4 py-2 text-left font-label-md text-on-surface hover:bg-surface-variant flex items-center gap-3"
                    >
                      <span className="material-symbols-outlined text-[18px]">{isUnread ? 'mark_chat_read' : 'mark_chat_unread'}</span>
                      {isUnread ? 'Đánh dấu đã đọc' : 'Đánh dấu chưa đọc'}
                    </button>
                    <button 
                      onClick={(e) => handleAction(e, conv._id, isMuted ? 'unmute' : 'mute')}
                      className="px-4 py-2 text-left font-label-md text-on-surface hover:bg-surface-variant flex items-center gap-3"
                    >
                      <span className="material-symbols-outlined text-[18px]">{isMuted ? 'notifications_active' : 'notifications_off'}</span>
                      {isMuted ? 'Bật thông báo' : 'Tắt thông báo'}
                    </button>
                    <button 
                      onClick={(e) => handleAction(e, conv._id, 'delete')}
                      className="px-4 py-2 text-left font-label-md text-error hover:bg-error-container hover:text-on-error-container flex items-center gap-3"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                      Xoá đoạn chat
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Chat Area */}
      <section className="flex-1 flex flex-col bg-surface-bright h-full relative w-full">
        {/* Header */}
        <div className="h-[72px] px-lg border-b border-outline-variant flex items-center justify-between bg-surface-container-lowest flex-shrink-0 z-10">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-secondary-container flex items-center justify-center text-xl font-bold overflow-hidden">
              {receiverId === 'global_room' ? 'GR' : (
                <img src={activeChat?.participants?.find(p => p._id !== user._id)?.avatar || 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png'} className="w-full h-full object-cover" alt="Avatar" />
              )}
            </div>
            <div>
              <h2 className="font-h3 text-h3 text-on-surface m-0 leading-tight">{getChatName()}</h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-secondary"></span>
                <span className="font-label-sm text-label-sm text-outline">Online</span>
              </div>
            </div>
          </div>

          {/* Call buttons – shown only in 1-on-1 conversations */}
          {receiverId !== 'global_room' && (
            <VideoCall
              socket={socket}
              currentUser={user}
              targetUser={activeChat?.participants?.find(p => p._id !== user._id)}
            />
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto chat-scroll p-lg flex flex-col gap-6">
          {messages.map((msg, index) => {
            const actualSenderId = typeof msg.senderId === 'object' ? msg.senderId?._id : msg.senderId;
            const isMe = actualSenderId === user?._id;
            const senderName = msg.senderName || msg.senderId?.name || '?';
            
            return (
              <div key={index} className={`flex gap-3 max-w-[80%] ${isMe ? 'self-end flex-row-reverse' : ''}`}>
                <div className="w-8 h-8 rounded-full bg-surface-variant flex items-center justify-center text-xs mt-auto font-bold text-on-surface-variant">
                  {senderName.charAt(0).toUpperCase()}
                </div>
                <div className={`flex flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className={`p-4 rounded-2xl shadow-sm font-body-md text-body-md ${isMe ? 'bg-secondary-fixed text-on-secondary-fixed rounded-br-sm' : 'bg-primary-fixed text-on-primary-fixed rounded-bl-sm'}`}>
                    {msg.content}
                  </div>
                  <span className="font-label-sm text-[11px] text-outline">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
        
        {/* Input */}
        <form onSubmit={sendMessage} className="p-md bg-surface-container-lowest border-t border-outline-variant flex-shrink-0">
          <div className="bg-surface rounded-xl border border-outline-variant flex items-center p-2 gap-2">
            <input 
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="flex-1 bg-transparent border-none focus:ring-0 py-2 px-3 font-body-md text-body-md outline-none" 
              placeholder="Type a message..." 
            />
            <button type="submit" className="bg-primary text-on-primary p-3 rounded-lg flex items-center justify-center transition-colors hover:bg-primary-container hover:text-on-primary-container">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
            </button>
          </div>
        </form>
      </section>
    </main>
  );
};

export default Chat;
