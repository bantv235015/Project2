import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const Login = () => {
  const navigate = useNavigate();
  const { login, register } = useContext(AuthContext);

  // 'login' | 'register' | 'forgot-email' | 'forgot-reset'
  const [view, setView] = useState('login');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student'
  });
  const [resetData, setResetData] = useState({
    email: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleResetChange = (e) => {
    setResetData({ ...resetData, [e.target.id]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (view === 'login') {
        await login(formData.email, formData.password);
      } else {
        await register(formData.name, formData.email, formData.password, formData.role);
      }
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.message || 'Đã có lỗi xảy ra');
    }
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      // We use a lightweight check — the reset endpoint itself will verify
      // For step 1, just move to step 2 (backend will validate on actual reset)
      if (!resetData.email) {
        setError('Vui lòng nhập email');
        return;
      }
      setView('forgot-reset');
    } catch (err) {
      setError(err.response?.data?.message || 'Đã có lỗi xảy ra');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (resetData.newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }

    if (resetData.newPassword !== resetData.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }

    try {
      const res = await api.post('/auth/reset-password', {
        email: resetData.email,
        newPassword: resetData.newPassword
      });
      setSuccess(res.data.message || 'Đổi mật khẩu thành công!');
      setResetData({ email: '', newPassword: '', confirmPassword: '' });
      // Auto-switch back to login after 2s
      setTimeout(() => {
        setView('login');
        setSuccess('');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Đã có lỗi xảy ra');
    }
  };

  const switchToForgot = () => {
    setError('');
    setSuccess('');
    setResetData({ email: '', newPassword: '', confirmPassword: '' });
    setView('forgot-email');
  };

  const switchToLogin = () => {
    setError('');
    setSuccess('');
    setView('login');
  };

  const isLoginOrRegister = view === 'login' || view === 'register';

  const getTitle = () => {
    switch (view) {
      case 'login': return 'Welcome back. Please enter your details.';
      case 'register': return 'Create an account to join us.';
      case 'forgot-email': return 'Nhập email tài khoản của bạn để đặt lại mật khẩu.';
      case 'forgot-reset': return `Đặt mật khẩu mới cho ${resetData.email}`;
      default: return '';
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center relative overflow-hidden">
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center" 
        style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDoLJo97RMxm-mRiCpcuJWM_cZe7bJWtrz9uek0NSTYCT2MmOl7XJbh0xWoQ-Kfq86W3ZPjxT7mXUYsJUrO0ZXvdpUGCYpvZqSRwRBSQ3eUrn1Bc-CaFqpppYDhL7gxvz-ITMFAE6s8AhGBw_MlO0DTwtRqiKg6hu5B7XEjiuaEpaVnudSyaQzjW2Q-DNhzWYIFFybKS7d9R2c20jDJUNVK9ZroyvSL8WOh8V1VrcvNXVwVoTUwN0gezBZj3kU1P9e4S74FdB2hq4w')" }}
      ></div>
      
      <div className="absolute inset-0 z-0 bg-surface/85 backdrop-blur-md"></div>
      
      <main className="relative z-10 w-full max-w-[440px] mx-gutter bg-surface-container-lowest rounded-xl shadow-lg shadow-primary/5 p-xl flex flex-col gap-xl">
        <div className="flex flex-col items-center gap-xs">
          <div className="flex items-center gap-sm mb-sm">
            <span className="material-symbols-outlined text-[32px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>school</span>
            <h1 className="font-h2 text-h2 text-primary">EduConnect</h1>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant text-center">
            {getTitle()}
          </p>
        </div>
        
        {error && <div className="p-3 bg-error-container text-on-error-container rounded-lg text-sm">{error}</div>}
        {success && <div className="p-3 bg-tertiary-container text-on-tertiary-container rounded-lg text-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          {success}
        </div>}

        {/* ===== LOGIN / REGISTER FORM ===== */}
        {isLoginOrRegister && (
          <>
            <form className="flex flex-col gap-lg" onSubmit={handleSubmit}>
              {view === 'register' && (
                <div className="flex flex-col gap-xs">
                  <label className="font-label-md text-label-md text-on-surface" htmlFor="name">Full Name</label>
                  <input 
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-[12px] font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none" 
                    id="name" 
                    placeholder="John Doe" 
                    type="text" 
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>
              )}

              <div className="flex flex-col gap-xs">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="email">Email</label>
                <input 
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-[12px] font-body-md text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors shadow-sm shadow-primary/5" 
                  id="email" 
                  placeholder="student@university.edu" 
                  type="email" 
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
              
              <div className="flex flex-col gap-xs">
                <div className="flex items-center justify-between">
                  <label className="font-label-md text-label-md text-on-surface" htmlFor="password">Password</label>
                  {view === 'login' && (
                    <button 
                      type="button"
                      className="font-label-sm text-label-sm text-primary hover:text-primary-fixed-dim transition-colors"
                      onClick={switchToForgot}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input 
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-[12px] font-body-md text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors shadow-sm shadow-primary/5" 
                  id="password" 
                  placeholder="••••••••" 
                  type="password" 
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>

              {view === 'register' && (
                <div className="flex flex-col gap-xs">
                  <label className="font-label-md text-label-md text-on-surface" htmlFor="role">I am a</label>
                  <select 
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-[12px] font-body-md text-body-md text-on-surface focus:border-primary outline-none" 
                    id="role" 
                    value={formData.role}
                    onChange={handleChange}
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                    <option value="parent">Parent</option>
                  </select>
                </div>
              )}
              
              <button 
                className="w-full bg-primary text-on-primary font-label-md text-label-md py-[14px] rounded-lg shadow-sm shadow-primary/10 hover:bg-surface-tint active:scale-[0.98] transition-all flex items-center justify-center gap-sm mt-xs" 
                type="submit"
              >
                {view === 'login' ? 'Log In' : 'Sign Up'}
              </button>
            </form>
            
            <p className="font-body-md text-body-md text-on-surface-variant text-center mt-sm">
              {view === 'login' ? "Don't have an account? " : "Already have an account? "}
              <button 
                type="button"
                className="font-label-md text-label-md text-primary hover:text-primary-fixed-dim transition-colors" 
                onClick={() => setView(view === 'login' ? 'register' : 'login')}
              >
                {view === 'login' ? 'Sign up' : 'Log in'}
              </button>
            </p>
          </>
        )}

        {/* ===== FORGOT PASSWORD - STEP 1: ENTER EMAIL ===== */}
        {view === 'forgot-email' && (
          <>
            <form className="flex flex-col gap-lg" onSubmit={handleVerifyEmail}>
              <div className="flex flex-col gap-xs">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="email">Email</label>
                <input 
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-[12px] font-body-md text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors shadow-sm shadow-primary/5" 
                  id="email" 
                  placeholder="student@university.edu" 
                  type="email" 
                  value={resetData.email}
                  onChange={handleResetChange}
                  required
                />
              </div>

              <button 
                className="w-full bg-primary text-on-primary font-label-md text-label-md py-[14px] rounded-lg shadow-sm shadow-primary/10 hover:bg-surface-tint active:scale-[0.98] transition-all flex items-center justify-center gap-sm mt-xs" 
                type="submit"
              >
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                Tiếp tục
              </button>
            </form>

            <p className="font-body-md text-body-md text-on-surface-variant text-center mt-sm">
              <button 
                type="button"
                className="font-label-md text-label-md text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-1 mx-auto"
                onClick={switchToLogin}
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                Quay lại đăng nhập
              </button>
            </p>
          </>
        )}

        {/* ===== FORGOT PASSWORD - STEP 2: NEW PASSWORD ===== */}
        {view === 'forgot-reset' && (
          <>
            <form className="flex flex-col gap-lg" onSubmit={handleResetPassword}>
              <div className="flex flex-col gap-xs">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="newPassword">Mật khẩu mới</label>
                <input 
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-[12px] font-body-md text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors shadow-sm shadow-primary/5" 
                  id="newPassword" 
                  placeholder="••••••••" 
                  type="password" 
                  value={resetData.newPassword}
                  onChange={handleResetChange}
                  required
                  minLength={6}
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="confirmPassword">Xác nhận mật khẩu</label>
                <input 
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-[12px] font-body-md text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors shadow-sm shadow-primary/5" 
                  id="confirmPassword" 
                  placeholder="••••••••" 
                  type="password" 
                  value={resetData.confirmPassword}
                  onChange={handleResetChange}
                  required
                  minLength={6}
                />
              </div>

              <button 
                className="w-full bg-primary text-on-primary font-label-md text-label-md py-[14px] rounded-lg shadow-sm shadow-primary/10 hover:bg-surface-tint active:scale-[0.98] transition-all flex items-center justify-center gap-sm mt-xs" 
                type="submit"
              >
                <span className="material-symbols-outlined text-[20px]">lock_reset</span>
                Đặt lại mật khẩu
              </button>
            </form>

            <p className="font-body-md text-body-md text-on-surface-variant text-center mt-sm">
              <button 
                type="button"
                className="font-label-md text-label-md text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-1 mx-auto"
                onClick={() => { setView('forgot-email'); setError(''); }}
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                Quay lại nhập email
              </button>
            </p>
          </>
        )}
      </main>
    </div>
  );
};

export default Login;
