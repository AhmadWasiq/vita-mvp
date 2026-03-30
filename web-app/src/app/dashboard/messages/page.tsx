'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import api from '@/lib/api';
import { Card, Badge } from '@/components/ui';
import Button from '@/components/ui/Button';
import { Conversation } from '@/types/models';

// Mock data for initial development (will be replaced with API data)
const mockConversations = [
  {
    id: 'conv-1',
    participants: [
      {
        id: '1',
        firstName: 'Jane',
        lastName: 'Cooper',
        role: 'patient',
        profileImage: ''
      },
      {
        id: 'doctor-1',
        firstName: 'Dr. John',
        lastName: 'Smith',
        role: 'doctor',
        profileImage: ''
      }
    ],
    lastMessage: {
      content: 'Thank you for the information, I will follow your advice.',
      sender: '1',
      createdAt: '2023-03-10T14:30:00Z',
      isRead: true
    },
    createdAt: '2023-03-10T10:00:00Z',
    updatedAt: '2023-03-10T14:30:00Z'
  },
  {
    id: 'conv-2',
    participants: [
      {
        id: '2',
        firstName: 'John',
        lastName: 'Smith',
        role: 'patient',
        profileImage: ''
      },
      {
        id: 'doctor-1',
        firstName: 'Dr. John',
        lastName: 'Smith',
        role: 'doctor',
        profileImage: ''
      }
    ],
    lastMessage: {
      content: 'I still have a fever of 101°F. Should I increase medication dosage?',
      sender: '2',
      createdAt: '2023-03-09T16:45:00Z',
      isRead: false
    },
    createdAt: '2023-03-08T11:15:00Z',
    updatedAt: '2023-03-09T16:45:00Z'
  },
  {
    id: 'conv-3',
    participants: [
      {
        id: '3',
        firstName: 'Emily',
        lastName: 'Davis',
        role: 'patient',
        profileImage: ''
      },
      {
        id: 'doctor-1',
        firstName: 'Dr. John',
        lastName: 'Smith',
        role: 'doctor',
        profileImage: ''
      }
    ],
    lastMessage: {
      content: 'Your appointment is confirmed for March 16th at 9:15 AM.',
      sender: 'doctor-1',
      createdAt: '2023-03-08T11:40:00Z',
      isRead: true
    },
    createdAt: '2023-03-05T09:30:00Z',
    updatedAt: '2023-03-08T11:40:00Z'
  }
] as Conversation[];

export default function MessagesPage() {
  // We'll use the useFetch hook with real API when endpoint is ready
  // const { data, isLoading, error } = useFetch<{data: Conversation[]}>(api.messages.getConversations);
  
  // For now, we'll use mock data
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isVisible, setIsVisible] = useState(false);
  
  // Animation effect on load
  useEffect(() => {
    setIsVisible(true);
    
    // Simulate loading
    const timer = setTimeout(() => {
      setConversations(mockConversations);
      setIsLoading(false);
    }, 1200);
    
    return () => clearTimeout(timer);
  }, []);

  // Filter conversations based on search term
  const filteredConversations = conversations.filter(conversation => {
    const patient = conversation.participants.find(p => p.role === 'patient');
    if (!patient) return false;
    
    const fullName = `${patient.firstName} ${patient.lastName}`.toLowerCase();
    return fullName.includes(searchTerm.toLowerCase()) || 
           conversation.lastMessage.content.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Function to format date in a user-friendly way
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: 'numeric',
        hour12: true
      }).format(date);
    } else if (diffDays < 7) {
      return new Intl.DateTimeFormat('en-US', {
        weekday: 'short'
      }).format(date);
    } else {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric'
      }).format(date);
    }
  };

  // Function to get patient name from conversation
  const getPatientName = (conversation: Conversation) => {
    const patient = conversation.participants.find(p => p.role === 'patient');
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Unknown Patient';
  };

  // Function to get patient ID from conversation
  const getPatientId = (conversation: Conversation) => {
    const patient = conversation.participants.find(p => p.role === 'patient');
    return patient ? patient.id : '';
  };

  // Get initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('');
  };

  // Get unread count
  const getUnreadCount = () => {
    return conversations.filter(c => !c.lastMessage.isRead && c.lastMessage.sender !== 'doctor-1').length;
  };

  if (isLoading) {
    return (
      <div className="space-y-6 p-4">
        <div className="flex justify-between items-center mb-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-10 bg-gray-200 rounded w-32"></div>
        </div>
        <div className="h-12 bg-gray-100 rounded mb-6"></div>
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-gray-100 rounded"></div>
          ))}
        </div>
        <div className="bg-white shadow rounded-lg p-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="mb-4 flex items-center">
              <div className="h-12 w-12 rounded-full bg-gray-200 mr-4"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                <div className="h-3 bg-gray-100 rounded w-2/3"></div>
              </div>
              <div className="h-4 bg-gray-100 rounded w-16"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 p-4 transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#0c4a6e] relative pb-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-1/3 after:h-1 after:bg-gradient-to-r after:from-[#0ea5e9] after:to-[#38bdf8]">
          Messages
        </h1>
        <Link href="/dashboard/messages/new">
          <Button 
            variant="gradient" 
            className="flex items-center transform transition-transform duration-200 hover:scale-105"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            New Message
          </Button>
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg className="h-5 w-5 text-[#94a3b8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="search"
          className="block w-full pl-10 pr-3 py-2 border border-[#e0f2fe] rounded-md focus:outline-none focus:ring-[#0ea5e9] focus:border-[#0ea5e9] transition-colors duration-200 bg-white placeholder-[#94a3b8] text-[#0c4a6e]"
          placeholder="Search conversations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Message Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card 
          variant="gradient" 
          className="transform transition-all duration-300 hover:scale-105 hover:rotate-1"
        >
          <div className="p-4">
            <div className="flex justify-between mb-2">
              <h3 className="text-[#0c4a6e] font-medium">Unread Messages</h3>
              <div className="bg-[#bae6fd] p-1.5 rounded-full">
                <svg className="w-4 h-4 text-[#0284c7]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
            <div className="flex items-center">
              <p className="text-2xl font-bold text-[#0c4a6e]">{getUnreadCount()}</p>
              {getUnreadCount() > 0 && (
                <Badge 
                  variant="primary" 
                  label="Attention needed" 
                  className="ml-2 scale-90"
                />
              )}
            </div>
          </div>
        </Card>

        <Card 
          variant="gradient" 
          className="transform transition-all duration-300 hover:scale-105 hover:rotate-1"
        >
          <div className="p-4">
            <div className="flex justify-between mb-2">
              <h3 className="text-[#0c4a6e] font-medium">Active Conversations</h3>
              <div className="bg-[#bae6fd] p-1.5 rounded-full">
                <svg className="w-4 h-4 text-[#0284c7]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                </svg>
              </div>
            </div>
            <p className="text-2xl font-bold text-[#0c4a6e]">{conversations.length}</p>
          </div>
        </Card>

        <Card 
          variant="gradient" 
          className="transform transition-all duration-300 hover:scale-105 hover:rotate-1"
        >
          <div className="p-4">
            <div className="flex justify-between mb-2">
              <h3 className="text-[#0c4a6e] font-medium">Response Rate</h3>
              <div className="bg-[#bae6fd] p-1.5 rounded-full">
                <svg className="w-4 h-4 text-[#0284c7]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
            </div>
            <div className="flex items-center">
              <p className="text-2xl font-bold text-[#0c4a6e]">98%</p>
              <span className="text-green-500 text-xs flex items-center ml-2">
                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
                2.1%
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Conversations List */}
      <div>
        <h2 className="text-lg font-medium text-[#0c4a6e] mb-2">Recent Conversations</h2>
        <Card variant="bordered" className="overflow-hidden">
          {filteredConversations.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-[#f0f9ff] rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-[#0ea5e9]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-[#0c4a6e] mb-2">No conversations found</h3>
              <p className="text-[#64748b] mb-6">No messages match your search criteria.</p>
              <Button 
                variant="outline"
                className="inline-flex items-center"
                onClick={() => setSearchTerm('')}
              >
                Clear search
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-[#e0f2fe]">
              {filteredConversations.map((conversation) => (
                <li 
                  key={conversation.id}
                  className="relative hover:bg-[#f8fafc] transition-colors duration-200 group"
                >
                  <Link 
                    href={`/dashboard/messages/${conversation.id}`} 
                    className="block p-4"
                  >
                    <div className="flex items-center">
                      <div className="relative">
                        <div className={`w-12 h-12 rounded-full bg-gradient-to-r from-[#e0f2fe] to-[#bae6fd] flex items-center justify-center text-[#0284c7] font-bold shadow-sm`}>
                          {getInitials(getPatientName(conversation))}
                        </div>
                        {!conversation.lastMessage.isRead && conversation.lastMessage.sender !== 'doctor-1' && (
                          <span className="absolute top-0 right-0 block h-3 w-3 rounded-full bg-[#0ea5e9] border-2 border-white animate-pulse"></span>
                        )}
                      </div>
                      <div className="ml-4 flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-[#0c4a6e] truncate">{getPatientName(conversation)}</p>
                          <p className="text-xs text-[#64748b] whitespace-nowrap ml-2">
                            {formatDate(conversation.lastMessage.createdAt)}
                          </p>
                        </div>
                        <p className={`text-sm truncate ${
                          !conversation.lastMessage.isRead && conversation.lastMessage.sender !== 'doctor-1'
                            ? 'font-medium text-[#334155]'
                            : 'text-[#64748b]'
                        }`}>
                          {conversation.lastMessage.sender === 'doctor-1' ? 'You: ' : ''}
                          {conversation.lastMessage.content}
                        </p>
                      </div>
                    </div>
                    <div className="absolute right-4 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <Button 
                        variant="outline"
                        size="sm"
                        className="text-xs"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                        </svg>
                      </Button>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
} 