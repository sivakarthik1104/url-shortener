import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Toaster, toast } from 'react-hot-toast';
import { 
  FiCopy, FiLink, FiUser, FiLock, FiClock, 
  FiEdit, FiTrash2, FiExternalLink, FiLogIn, 
  FiLogOut, FiUserPlus, FiX, FiMenu, FiPlus, FiSearch 
} from 'react-icons/fi';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to include auth token if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default function App() {
  // State management
  const [longUrl, setLongUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [title, setTitle] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');
  const [expiresInDays, setExpiresInDays] = useState(30);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('token'));
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({ username: '', email: '', password: '' });
  const [activeTab, setActiveTab] = useState('url');
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Toggle mobile menu
  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  // Load history from localStorage on component mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('links');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to load history:', e);
      }
    }
  }, []);

  // Handle URL shortening
  async function handleShorten(e) {
    e.preventDefault();
    setError('');
    
    if (!longUrl) {
      toast.error('Please enter a URL to shorten');
      return;
    }

    const loadingToast = toast.loading('Shortening URL...');
    
    try {
      setIsLoading(true);
      
      const urlData = {
        longUrl,
        title: title || undefined,
        shortId: customAlias || undefined,
        isPrivate,
        password: isPrivate && password ? password : undefined,
        expiresInDays: expiresInDays || undefined
      };

      const response = await api.post('/api/urls', urlData);
      
      if (response.data && response.data.success) {
        const newUrl = response.data.data;
        setResult(newUrl);
        const updatedHistory = [newUrl, ...history].slice(0, 20);
        setHistory(updatedHistory);
        localStorage.setItem('links', JSON.stringify(updatedHistory));
        
        // Reset form
        setLongUrl('');
        setTitle('');
        setCustomAlias('');
        setIsPrivate(false);
        setPassword('');
        
        toast.success('URL shortened successfully!');
      }
    } catch (err) {
      console.error('Error shortening URL:', err);
      const errorMessage = err.response?.data?.message || 
                         err.response?.data?.error || 
                         'Failed to shorten URL. Please try again.';
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
      toast.dismiss(loadingToast);
    }
  }

  // Handle user login
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/api/auth/login', loginData);
      if (response.data && response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        setIsLoggedIn(true);
        setShowAuthModal(false);
        setError('');
        toast.success('Logged in successfully!');
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Login failed. Please try again.';
      toast.error(errorMsg);
    }
  };

  // Handle user registration
  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/api/auth/register', registerData);
      if (response.data && response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        setIsLoggedIn(true);
        setShowAuthModal(false);
        setError('');
        toast.success('Registration successful!');
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Registration failed. Please try again.';
      toast.error(errorMsg);
    }
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsLoggedIn(false);
    setResult(null);
    setActiveTab('url');
    toast.success('Logged out successfully!');
  };

  // Copy to clipboard function with visual feedback
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      toast.success('Copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }).catch(err => {
      console.error('Failed to copy:', err);
      toast.error('Failed to copy to clipboard');
    });
  };

  // Filter history based on search query
  const filteredHistory = history.filter(link => 
    link.longUrl.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (link.title && link.title.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Toast Notifications */}
      <Toaster position="top-right" toastOptions={{
        style: {
          borderRadius: '12px',
          padding: '16px',
          background: '#fff',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        },
      }} />
      
      {/* Navigation */}
      <nav className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center">
                <FiLink className="h-6 w-6 text-indigo-600" />
                <span className="ml-2 text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  ShortLink
                </span>
              </div>
              <div className="hidden md:ml-10 md:flex md:space-x-8">
                <button
                  onClick={() => setActiveTab('url')}
                  className={`${activeTab === 'url' ? 'border-indigo-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'} inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium`}
                >
                  <FiLink className="mr-1" /> Shorten URL
                </button>
                {isLoggedIn && (
                  <button
                    onClick={() => setActiveTab('history')}
                    className={`${activeTab === 'history' ? 'border-indigo-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'} inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium`}
                  >
                    <FiClock className="mr-1" /> My Links
                  </button>
                )}
              </div>
            </div>
            
            {/* Desktop Auth Buttons */}
            <div className="hidden md:ml-6 md:flex md:items-center space-x-4">
              {isLoggedIn ? (
                <>
                  <div className="flex items-center bg-gray-100 rounded-full px-4 py-1.5">
                    <FiUser className="h-4 w-4 text-gray-500 mr-2" />
                    <span className="text-sm font-medium text-gray-700">
                      {JSON.parse(localStorage.getItem('user'))?.username || 'User'}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="flex items-center px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-red-500 to-pink-500 rounded-lg hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    <FiLogOut className="mr-2" /> Logout
                  </button>
                </>
              ) : (
                <div className="flex space-x-3">
                  <button
                    onClick={() => {
                      setShowAuthModal(true);
                      setIsRegistering(false);
                    }}
                    className="px-4 py-2 text-sm font-medium text-indigo-600 bg-white border border-indigo-600 rounded-lg hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                  >
                    <FiLogIn className="inline mr-1" /> Login
                  </button>
                  <button
                    onClick={() => {
                      setShowAuthModal(true);
                      setIsRegistering(true);
                    }}
                    className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-opacity"
                  >
                    <FiUserPlus className="inline mr-1" /> Sign Up
                  </button>
                </div>
              )}
            </div>
            
            {/* Mobile menu button */}
            <div className="-mr-2 flex items-center md:hidden">
              <button
                onClick={toggleMobileMenu}
                type="button"
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500"
                aria-expanded="false"
              >
                <span className="sr-only">Open main menu</span>
                {isMobileMenuOpen ? (
                  <FiX className="block h-6 w-6" />
                ) : (
                  <FiMenu className="block h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
        
        {/* Mobile menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden">
            <div className="pt-2 pb-3 space-y-1">
              <button
                onClick={() => {
                  setActiveTab('url');
                  setIsMobileMenuOpen(false);
                }}
                className={`${activeTab === 'url' ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'border-transparent text-gray-600 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-800'} block pl-3 pr-4 py-2 border-l-4 text-base font-medium w-full text-left`}
              >
                <FiLink className="inline mr-2" /> Shorten URL
              </button>
              
              {isLoggedIn && (
                <button
                  onClick={() => {
                    setActiveTab('history');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`${activeTab === 'history' ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'border-transparent text-gray-600 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-800'} block pl-3 pr-4 py-2 border-l-4 text-base font-medium w-full text-left`}
                >
                  <FiClock className="inline mr-2" /> My Links
                </button>
              )}
              
              {isLoggedIn ? (
                <div className="pt-4 pb-3 border-t border-gray-200">
                  <div className="flex items-center px-4">
                    <div className="flex-shrink-0">
                      <FiUser className="h-10 w-10 rounded-full bg-indigo-100 p-2 text-indigo-500" />
                    </div>
                    <div className="ml-3">
                      <div className="text-base font-medium text-gray-800">
                        {JSON.parse(localStorage.getItem('user'))?.username || 'User'}
                      </div>
                      <div className="text-sm font-medium text-gray-500">
                        {JSON.parse(localStorage.getItem('user'))?.email}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1">
                    <button
                      onClick={() => {
                        handleLogout();
                        setIsMobileMenuOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-base font-medium text-red-600 hover:bg-red-50 hover:text-red-800"
                    >
                      <FiLogOut className="inline mr-2" /> Sign out
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-4 pb-3 border-t border-gray-200">
                  <div className="space-y-1">
                    <button
                      onClick={() => {
                        setShowAuthModal(true);
                        setIsRegistering(false);
                        setIsMobileMenuOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-100"
                    >
                      <FiLogIn className="inline mr-2" /> Login
                    </button>
                    <button
                      onClick={() => {
                        setShowAuthModal(true);
                        setIsRegistering(true);
                        setIsMobileMenuOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-base font-medium text-indigo-600 hover:bg-indigo-50"
                    >
                      <FiUserPlus className="inline mr-2" /> Create Account
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      <main className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Authentication Modal */}
        {showAuthModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">
                    {isRegistering ? 'Create an account' : 'Welcome back!'}
                  </h2>
                  <button 
                    onClick={() => setShowAuthModal(false)}
                    className="text-gray-400 hover:text-gray-500"
                  >
                    <FiX className="h-6 w-6" />
                  </button>
                </div>
                
                {/* Tabs */}
                <div className="mb-6">
                  <div className="flex border-b border-gray-200">
                    <button
                      onClick={() => setIsRegistering(false)}
                      className={`py-2 px-4 font-medium text-sm ${
                        !isRegistering
                          ? 'border-b-2 border-blue-500 text-blue-600'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      onClick={() => setIsRegistering(true)}
                      className={`py-2 px-4 font-medium text-sm ${
                        isRegistering
                          ? 'border-b-2 border-blue-500 text-blue-600'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>
                </div>

                {/* Login Form */}
                {!isRegistering ? (
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label htmlFor="login-email" className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        id="login-email"
                        required
                        value={loginData.email}
                        onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        placeholder="you@example.com"
                      />
                    </div>
                    <div>
                      <label htmlFor="login-password" className="block text-sm font-medium text-gray-700 mb-1">
                        Password
                      </label>
                      <input
                        type="password"
                        id="login-password"
                        required
                        value={loginData.password}
                        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        placeholder="••••••••"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
                    >
                      Sign in
                    </button>
                  </form>
                ) : (
                  /* Register Form */
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                      <label htmlFor="register-username" className="block text-sm font-medium text-gray-700 mb-1">
                        Username
                      </label>
                      <input
                        type="text"
                        id="register-username"
                        required
                        value={registerData.username}
                        onChange={(e) => setRegisterData({ ...registerData, username: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        placeholder="johndoe"
                      />
                    </div>
                    <div>
                      <label htmlFor="register-email" className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        id="register-email"
                        required
                        value={registerData.email}
                        onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        placeholder="you@example.com"
                      />
                    </div>
                    <div>
                      <label htmlFor="register-password" className="block text-sm font-medium text-gray-700 mb-1">
                        Password
                      </label>
                      <input
                        type="password"
                        id="register-password"
                        required
                        minLength="6"
                        value={registerData.password}
                        onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        placeholder="••••••••"
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Password must be at least 6 characters long
                      </p>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
                    >
                      Create Account
                    </button>
                  </form>
                )}
                
                <div className="mt-4 text-center text-sm text-gray-600">
                  {isRegistering ? (
                    <p>
                      Already have an account?{' '}
                      <button 
                        onClick={() => setIsRegistering(false)}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Sign in
                      </button>
                    </p>
                  ) : (
                    <p>
                      Don't have an account?{' '}
                      <button 
                        onClick={() => setIsRegistering(true)}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Sign up
                      </button>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="space-y-8">
          {/* URL Shortener Card */}
          {activeTab === 'url' && (
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Shorten a URL</h2>
                
                <form onSubmit={handleShorten} className="space-y-4">
                  <div>
                    <label htmlFor="longUrl" className="block text-sm font-medium text-gray-700 mb-1">
                      Long URL <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="url"
                      id="longUrl"
                      required
                      value={longUrl}
                      onChange={(e) => setLongUrl(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                      placeholder="https://example.com/very/long/url"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                        Title (optional)
                      </label>
                      <input
                        type="text"
                        id="title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        placeholder="My Awesome Link"
                      />
                    </div>
                    <div>
                      <label htmlFor="customAlias" className="block text-sm font-medium text-gray-700 mb-1">
                        Custom Alias (optional)
                      </label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                          {window.location.host}/
                        </span>
                        <input
                          type="text"
                          id="customAlias"
                          value={customAlias}
                          onChange={(e) => setCustomAlias(e.target.value.replace(/[^a-zA-Z0-9-_]/g, ''))}
                          className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-r-md border border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="my-custom-alias"
                          pattern="[a-zA-Z0-9-_]+"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="isPrivate"
                        checked={isPrivate}
                        onChange={(e) => setIsPrivate(e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label htmlFor="isPrivate" className="ml-2 block text-sm text-gray-700">
                        Make this link private
                      </label>
                    </div>

                    {isPrivate && (
                      <div>
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                          Password
                        </label>
                        <input
                          type="password"
                          id="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                          placeholder="••••••••"
                          required={isPrivate}
                        />
                      </div>
                    )}

                    <div>
                      <label htmlFor="expiresInDays" className="block text-sm font-medium text-gray-700 mb-1">
                        Link Expiration
                      </label>
                      <select
                        id="expiresInDays"
                        value={expiresInDays}
                        onChange={(e) => setExpiresInDays(Number(e.target.value))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                      >
                        <option value="1">1 day</option>
                        <option value="7">7 days</option>
                        <option value="30" selected>30 days</option>
                        <option value="90">90 days</option>
                        <option value="365">1 year</option>
                        <option value="0">Never expire</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    >
                      {isLoading ? 'Shortening...' : 'Shorten URL'}
                    </button>
                  </div>
                </form>

                {result && (
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Your shortened URL</h3>
                    <div className="flex">
                      <input
                        type="text"
                        readOnly
                        value={`${window.location.origin}/${result.shortId}`}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <button
                        onClick={() => copyToClipboard(`${window.location.origin}/${result.shortId}`)}
                        className="inline-flex items-center px-4 py-2 border border-l-0 border-gray-300 rounded-r-lg bg-white text-sm font-medium text-blue-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-blue-500"
                      >
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <div className="mt-2 text-sm text-gray-500">
                      <p>Original URL: <a href={result.longUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate inline-block max-w-xs">{result.longUrl}</a></p>
                      {result.expiresAt && (
                        <p>Expires: {new Date(result.expiresAt).toLocaleDateString()}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* History/My Links Tab */}
          {activeTab === 'history' && (
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">My Links</h2>
                  <div className="mt-4 md:mt-0 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiSearch className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      placeholder="Search links..."
                    />
                  </div>
                </div>

                {filteredHistory.length > 0 ? (
                  <div className="space-y-4">
                    {filteredHistory.map((link) => (
                      <div key={link.shortId} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex-1 min-w-0">
                            {link.title && (
                              <h3 className="text-lg font-medium text-gray-900 truncate">{link.title}</h3>
                            )}
                            <div className="mt-1 flex items-center text-sm text-gray-500">
                              <a 
                                href={`${window.location.origin}/${link.shortId}`} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline truncate inline-block max-w-xs"
                              >
                                {window.location.host}/{link.shortId}
                              </a>
                              <button
                                onClick={() => copyToClipboard(`${window.location.origin}/${link.shortId}`)}
                                className="ml-2 text-gray-400 hover:text-gray-600"
                                title="Copy to clipboard"
                              >
                                <FiCopy className="h-4 w-4" />
                              </button>
                            </div>
                            <p className="mt-1 text-sm text-gray-500 truncate">
                              <a 
                                href={link.longUrl} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="hover:underline"
                              >
                                {link.longUrl}
                              </a>
                            </p>
                            {link.clicks > 0 && (
                              <p className="mt-1 text-xs text-gray-400">
                                {link.clicks} {link.clicks === 1 ? 'click' : 'clicks'}
                              </p>
                            )}
                          </div>
                          <div className="mt-2 sm:mt-0 sm:ml-4 flex-shrink-0">
                            <div className="flex space-x-2">
                              <a
                                href={`${window.location.origin}/${link.shortId}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                              >
                                <FiExternalLink className="h-4 w-4 mr-1" /> Open
                              </a>
                              <button
                                onClick={() => {
                                  setLongUrl(link.longUrl);
                                  setTitle(link.title || '');
                                  setCustomAlias('');
                                  setActiveTab('url');
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                              >
                                <FiEdit className="h-4 w-4 mr-1" /> Edit
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FiLink className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-lg font-medium text-gray-900">No links yet</h3>
                    <p className="mt-1 text-gray-500">Get started by creating a new shortened URL.</p>
                    <div className="mt-6">
                      <button
                        onClick={() => setActiveTab('url')}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        <FiPlus className="-ml-1 mr-2 h-5 w-5" />
                        New Short Link
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-500">
            &copy; {new Date().getFullYear()} ShortLink. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
