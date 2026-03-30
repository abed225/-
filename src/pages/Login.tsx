import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogIn } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-teal-50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center space-y-8">
        <div className="space-y-4">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-teal-400 rounded-full mx-auto flex items-center justify-center shadow-lg">
            <span className="text-4xl">⛺</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">نظام إدارة مخيم الحياة</h1>
          <p className="text-gray-500">سجل الدخول للمتابعة إلى لوحة التحكم</p>
        </div>

        <button
          onClick={login}
          className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-blue-500 hover:text-blue-600 transition-all duration-200 py-3 px-4 rounded-xl font-semibold shadow-sm"
        >
          <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
          <span>تسجيل الدخول بحساب جوجل</span>
        </button>
      </div>
    </div>
  );
}
