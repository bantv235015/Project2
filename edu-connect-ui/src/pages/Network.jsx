import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Network = () => {
    const [users, setUsers] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('All');
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUsers = async () => {
            setIsLoading(true);
            try {
                const { data } = await api.get(`/users/search?q=${searchQuery}`);
                setUsers(data);
            } catch (error) {
                console.error('Error fetching users:', error);
            } finally {
                setIsLoading(false);
            }
        };

        const debounce = setTimeout(() => {
            fetchUsers();
        }, 300);

        return () => clearTimeout(debounce);
    }, [searchQuery]);

    // Lọc theo Role
    const filteredUsers = users.filter(user => {
        if (activeFilter === 'All') return true;
        if (activeFilter === 'Teachers') return user.role === 'teacher';
        if (activeFilter === 'Students') return user.role === 'student';
        if (activeFilter === 'Parents') return user.role === 'parent';
        return true;
    });

    const getRoleIcon = (role) => {
        switch (role) {
            case 'teacher': return 'school';
            case 'student': return 'face';
            case 'parent': return 'family_restroom';
            default: return 'person';
        }
    };

    const getRoleDisplayName = (role) => {
        switch (role) {
            case 'teacher': return 'Teacher';
            case 'student': return 'Student';
            case 'parent': return 'Parent';
            default: return role;
        }
    };

    return (
        <div className="flex-1 overflow-y-auto w-full max-w-container-max mx-auto px-4 md:px-8 py-8 bg-slate-50 min-h-full">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-2">Discover People</h1>
                <p className="text-slate-600">Find teachers, students, and parents in your network.</p>
            </div>

            {/* Search & Filters */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
                <div className="relative w-full md:max-w-md">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">search</span>
                    <input 
                        className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-700 transition-shadow" 
                        placeholder="Search by name, role, or department..." 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 hide-scrollbar">
                    {['All', 'Teachers', 'Students', 'Parents'].map(filter => (
                        <button
                            key={filter}
                            onClick={() => setActiveFilter(filter)}
                            className={`px-5 py-2.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                                activeFilter === filter 
                                ? 'bg-[#005DA7] text-white shadow-md' 
                                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            {filter}
                        </button>
                    ))}
                </div>
            </div>

            {/* User Grid */}
            {isLoading ? (
                <div className="flex justify-center items-center py-20">
                    <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-500 border-t-transparent"></div>
                </div>
            ) : filteredUsers.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredUsers.map(user => (
                        <div 
                            key={user._id} 
                            onClick={() => navigate(`/profile/${user._id}`)}
                            className="bg-white rounded-2xl p-6 flex flex-col items-center text-center shadow-[0_2px_12px_rgba(0,0,0,0.04)] border border-slate-100 hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
                        >
                            {/* Avatar */}
                            <div className="w-24 h-24 rounded-full overflow-hidden mb-4 shadow-md bg-slate-100 ring-4 ring-white">
                                <img 
                                    src={user.avatar || 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png'} 
                                    alt={user.name} 
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                />
                            </div>

                            {/* Info */}
                            <h3 className="text-lg font-bold text-slate-900 mb-1">{user.name}</h3>
                            
                            {/* Role Badge */}
                            <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 mb-3">
                                <span className="material-symbols-outlined text-[14px]">{getRoleIcon(user.role)}</span>
                                {getRoleDisplayName(user.role)}
                            </div>

                            {/* Bio */}
                            <p className="text-sm text-slate-500 line-clamp-2 h-10 mb-6 px-2">
                                {user.bio || 'Available for collaboration and learning.'}
                            </p>

                            {/* Action Button */}
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/profile/${user._id}`);
                                }}
                                className="w-full mt-auto bg-[#005DA7] hover:bg-[#004A86] text-white py-2.5 rounded-xl font-medium transition-colors active:scale-[0.98]"
                            >
                                Connect
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                /* Empty State */
                <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-2xl border border-slate-100 shadow-sm">
                    <span className="material-symbols-outlined text-6xl text-slate-300 mb-4">search_off</span>
                    <h3 className="text-xl font-bold text-slate-700 mb-2">No users found</h3>
                    <p className="text-slate-500 max-w-md">We couldn't find anyone matching your search criteria. Try using different keywords or filters.</p>
                </div>
            )}
        </div>
    );
};

export default Network;
