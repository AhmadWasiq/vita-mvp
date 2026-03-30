'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // Check if user is authenticated
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const userRole = localStorage.getItem('user_role');
    
    if (!token || userRole !== 'doctor') {
      router.push('/auth/login');
    } else {
      setIsLoading(false);
    }

    // Check if sidebar state is saved in localStorage
    const savedSidebarState = localStorage.getItem('sidebar_collapsed');
    if (savedSidebarState !== null) {
      setIsCollapsed(savedSidebarState === 'true');
    }
  }, [router]);

  const toggleSidebar = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    localStorage.setItem('sidebar_collapsed', newState.toString());
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_role');
    router.push('/auth/login');
  };

  const navigateToProfile = () => {
    router.push('/dashboard/profile');
  };

  // Add the availability menu item to the navItems array (not adding a new menuItems array)
  const navItems = [
    {
      title: 'Dashboard',
      href: '/dashboard', 
      icon: (active: boolean) => (
        <svg className={`w-5 h-5 ${isCollapsed ? '' : 'mr-3'} ${active ? 'text-white' : 'text-[#bae6fd]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1h2a1 1 0 001-1v-7m-6 0v-3a1 1 0 011-1h2a1 1 0 011 1v3"></path>
        </svg>
      )
    },
    {
      title: 'Patients',
      href: '/dashboard/patients', 
      icon: (active: boolean) => (
        <svg className={`w-5 h-5 ${isCollapsed ? '' : 'mr-3'} ${active ? 'text-white' : 'text-[#bae6fd]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
        </svg>
      )
    },
    {
      title: 'Appointments',
      href: '/dashboard/appointments', 
      icon: (active: boolean) => (
        <svg className={`w-5 h-5 ${isCollapsed ? '' : 'mr-3'} ${active ? 'text-white' : 'text-[#bae6fd]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
        </svg>
      )
    },
    {
      title: 'Availability',
      href: '/dashboard/availability', 
      icon: (active: boolean) => (
        <svg className={`w-5 h-5 ${isCollapsed ? '' : 'mr-3'} ${active ? 'text-white' : 'text-[#bae6fd]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
      )
    },
    {
      title: 'Messages',
      href: '/dashboard/messages', 
      icon: (active: boolean) => (
        <svg className={`w-5 h-5 ${isCollapsed ? '' : 'mr-3'} ${active ? 'text-white' : 'text-[#bae6fd]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
        </svg>
      )
    },
    {
      title: 'Assistant',
      href: '/dashboard/assistant', 
      icon: (active: boolean) => (
        <svg className={`w-5 h-5 ${isCollapsed ? '' : 'mr-3'} ${active ? 'text-white' : 'text-[#bae6fd]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
        </svg>
      )
    }
  ];

  // Improved active state detection for deeply nested routes
  const isPathActive = (path: string) => {
    // Exact match (current path is exactly the nav item path)
    if (pathname === path) return true;
    
    // Special case for dashboard (don't highlight dashboard when in sub-routes)
    if (path === '/dashboard') {
      return pathname === '/dashboard' || pathname === '/dashboard/';
    }
    
    // For other sections, check if the current path starts with the nav item path
    // This ensures that deeper routes like /dashboard/messages/conv-1 will
    // correctly highlight the Messages nav item
    return path !== '/dashboard' && pathname.startsWith(`${path}/`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-[#0ea5e9] mb-4"></div>
          <div className="animate-pulse text-[#0369a1] font-medium">Loading your dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#f8fafc] pattern-bg">
      {/* Sidebar */}
      <div className={`hidden md:flex md:flex-shrink-0 transition-all duration-300 ease-in-out ${isCollapsed ? 'md:w-20' : 'md:w-64'}`}>
        <div className={`flex flex-col ${isCollapsed ? 'w-20' : 'w-64'} transition-all duration-300`}>
          <div className="flex flex-col h-0 flex-1 bg-gradient-to-br from-[#075985] via-[#0284c7] to-[#0ea5e9] shadow-xl relative">
            {/* Toggle sidebar button */}
            <button 
              onClick={toggleSidebar}
              className="absolute -right-3 top-16 bg-white rounded-full p-1 shadow-md text-[#0284c7] z-10 hover:bg-[#e0f2fe] transition-colors"
            >
              <svg className={`w-5 h-5 transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7"></path>
              </svg>
            </button>

            {/* Logo & Brand */}
            <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
              <div className={`flex items-center flex-shrink-0 px-4 pb-4 border-b border-[#38bdf8]/30 ${isCollapsed ? 'justify-center' : ''}`}>
                <div className="flex items-center">
                  <div className="bg-white p-2 rounded-lg shadow-md mr-3">
                    <svg className="h-7 w-7 text-[#0ea5e9]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path>
                    </svg>
                  </div>
                  {!isCollapsed && <h1 className="text-white text-xl font-bold">Vita Health</h1>}
                </div>
              </div>

              {/* Navigation Links */}
              <nav className="mt-6 flex-1 px-4 space-y-2">
                {navItems.map((item) => {
                  const isActive = isPathActive(item.href);
                  
                  return (
                    <Link
                      key={item.title || item.href}
                      href={item.href}
                      className={`
                        group flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-all duration-200 
                        ${
                          isActive
                            ? 'bg-[#0369a1] text-white shadow-md shadow-[#075985]/50 translate-x-1'
                            : 'text-[#bae6fd] hover:bg-[#0369a1]/50 hover:text-white hover:translate-x-1'
                        }
                        ${isCollapsed ? 'justify-center' : ''}
                      `}
                    >
                      {item.icon(isActive)}
                      {!isCollapsed && item.title && <span className="truncate">{item.title}</span>}
                      {!isCollapsed && isActive && (
                        <span className="ml-auto h-2 w-2 rounded-full bg-white animate-pulse"></span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* User Profile & Logout */}
            <div className="flex-shrink-0 flex border-t border-[#38bdf8]/30 p-4">
              <div className="flex-shrink-0 w-full transition-all duration-200">
                <div className="flex items-center">
                  <button
                    onClick={navigateToProfile}
                    className={`group flex items-center ${isCollapsed ? 'w-full justify-center' : ''} transition-all duration-200 hover:bg-[#0369a1]/50 p-2 rounded-lg`}
                  >
                    <div className="relative">
                      <span className="inline-block h-10 w-10 rounded-full overflow-hidden bg-gradient-to-r from-[#e0f2fe] to-[#bae6fd] p-1">
                        <svg className="h-full w-full text-[#0284c7]" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                      </span>
                      <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-green-400 ring-2 ring-white"></span>
                    </div>
                    {!isCollapsed && (
                      <div className="ml-3">
                        <p className="text-sm font-medium text-white">Dr. Smith</p>
                        <p className="text-xs font-medium text-[#7dd3fc] group-hover:text-white transition-colors">
                          View Profile
                        </p>
                      </div>
                    )}
                  </button>
                  
                  {!isCollapsed && (
                    <button
                      onClick={handleLogout}
                      className="ml-2 p-2 rounded-lg text-[#7dd3fc] hover:text-white hover:bg-[#0369a1]/50 transition-all duration-200"
                    >
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
                      </svg>
                    </button>
                  )}
                </div>
                
                {isCollapsed && (
                  <button
                    onClick={handleLogout}
                    className="mt-3 w-full flex justify-center p-2 rounded-lg text-[#7dd3fc] hover:text-white hover:bg-[#0369a1]/50 transition-all duration-200"
                  >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu button - for small screens */}
      <div className="md:hidden fixed top-0 left-0 z-30 w-full bg-gradient-to-r from-[#075985] to-[#0ea5e9] p-3 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="bg-white p-1 rounded-lg shadow-md mr-2">
              <svg className="h-6 w-6 text-[#0ea5e9]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path>
              </svg>
            </div>
            <h1 className="text-white text-lg font-bold">Vita Health</h1>
          </div>
          
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="text-white hover:bg-[#0369a1] rounded-md p-1"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      <div className={`md:hidden fixed inset-0 z-20 transition-opacity duration-300 ${isCollapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <div className="absolute inset-0 bg-black bg-opacity-50" onClick={() => setIsCollapsed(true)}></div>
        <div className={`absolute top-0 left-0 h-full w-64 bg-gradient-to-br from-[#075985] via-[#0284c7] to-[#0ea5e9] shadow-xl transform transition-transform duration-300 ${isCollapsed ? '-translate-x-full' : 'translate-x-0'}`}>
          <div className="flex flex-col h-full pt-16">
            <nav className="mt-2 px-4 space-y-2 overflow-y-auto flex-1">
              {navItems.map((item) => {
                const isActive = isPathActive(item.href);
                
                return (
                  <Link
                    key={item.title || item.href}
                    href={item.href}
                    onClick={() => setIsCollapsed(true)}
                    className={`
                      group flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-all duration-200 
                      ${
                        isActive
                          ? 'bg-[#0369a1] text-white shadow-md shadow-[#075985]/50'
                          : 'text-[#bae6fd] hover:bg-[#0369a1]/50 hover:text-white'
                      }
                    `}
                  >
                    {item.icon(isActive)}
                    <span className="truncate">{item.title}</span>
                    {isActive && (
                      <span className="ml-auto h-2 w-2 rounded-full bg-white animate-pulse"></span>
                    )}
                  </Link>
                );
              })}
            </nav>
            
            <div className="flex-shrink-0 border-t border-[#38bdf8]/30 p-4">
              <button
                onClick={navigateToProfile}
                className="w-full flex items-center group transition-all duration-200 hover:bg-[#0369a1]/50 p-2 rounded-lg mb-2"
              >
                <div className="relative">
                  <span className="inline-block h-10 w-10 rounded-full overflow-hidden bg-gradient-to-r from-[#e0f2fe] to-[#bae6fd] p-1">
                    <svg className="h-full w-full text-[#0284c7]" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                  </span>
                  <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-green-400 ring-2 ring-white"></span>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-white">Dr. Smith</p>
                  <p className="text-xs font-medium text-[#7dd3fc] group-hover:text-white transition-colors">
                    View Profile
                  </p>
                </div>
              </button>
              
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 p-2 rounded-lg text-[#7dd3fc] hover:text-white hover:bg-[#0369a1]/50 transition-all duration-200"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
                </svg>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col w-0 flex-1 overflow-hidden">
        <main className="flex-1 relative z-0 overflow-y-auto focus:outline-none">
          <div className={`py-6 ${isCollapsed ? 'md:px-3' : 'md:px-6'} transition-all duration-300 mt-12 md:mt-0`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
} 