import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Families from './pages/Families';
import Projects from './pages/Projects';
import Workers from './pages/Workers';
import Lectures from './pages/Lectures';
import Login from './pages/Login';
import PublicRegistration from './pages/PublicRegistration';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;
  if (!user) return <Navigate to="/login" />;
  
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register/:linkId" element={<PublicRegistration />} />
          
          <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="families" element={<Families />} />
            <Route path="projects" element={<Projects />} />
            <Route path="workers" element={<Workers />} />
            <Route path="lectures" element={<Lectures />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

