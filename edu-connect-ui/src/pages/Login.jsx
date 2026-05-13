import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Login = () => {
  const navigate = useNavigate();
  const { login, register } = useContext(AuthContext);

  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student'
  });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        await register(formData.name, formData.email, formData.password, formData.role);
      }
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.message || 'Đã có lỗi xảy ra');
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
            {isLogin ? 'Welcome back. Please enter your details.' : 'Create an account to join us.'}
          </p>
        </div>
        
        {error && <div className="p-3 bg-error-container text-on-error-container rounded-lg text-sm">{error}</div>}

        <form className="flex flex-col gap-lg" onSubmit={handleSubmit}>
          {!isLogin && (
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
              {isLogin && <a className="font-label-sm text-label-sm text-primary hover:text-primary-fixed-dim" href="#">Forgot password?</a>}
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

          {!isLogin && (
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
            {isLogin ? 'Log In' : 'Sign Up'}
          </button>
        </form>
        
        <p className="font-body-md text-body-md text-on-surface-variant text-center mt-sm">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button 
            type="button"
            className="font-label-md text-label-md text-primary hover:text-primary-fixed-dim transition-colors" 
            onClick={() => setIsLogin(!isLogin)}
          >
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </main>
    </div>
  );
};

export default Login;
