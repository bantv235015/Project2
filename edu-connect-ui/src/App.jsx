import React, { useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import Login from './pages/Login';
import Home from './pages/Home';
import Chat from './pages/Chat';
import Document from './pages/Document';
import UserProfile from './pages/UserProfile';
import ExternalProfile from './pages/ExternalProfile';
import Network from './pages/Network';
import LiveStream from './pages/LiveStream';
import Group from './pages/Group';
import { AuthProvider, AuthContext } from './context/AuthContext';

// Thành phần bảo vệ route
const PrivateRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return <div>Loading...</div>;
  return user ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Protected Routes wrapped in MainLayout */}
          <Route path="/" element={<PrivateRoute><MainLayout /></PrivateRoute>}>
            <Route index element={<Navigate to="/home" replace />} />
            <Route path="home" element={<Home />} />
            <Route path="chat" element={<Chat />} />
            <Route path="documents" element={<Document />} />
            <Route path="profile" element={<UserProfile />} />
            <Route path="network" element={<Network />} />
            <Route path="groups" element={<Group />} />
            <Route path="groups/:id" element={<Group />} />
            <Route path="profile/:id" element={<ExternalProfile />} />
            <Route path="external-profile" element={<ExternalProfile />} />
            <Route path="live" element={<LiveStream />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
