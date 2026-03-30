'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
// Import but don't use useFetch for now to avoid network errors
// import useFetch from '@/hooks/useFetch';
import api from '@/lib/api';
import { Conversation } from '@/types/models';
import StructuredSymptomView from '@/components/StructuredSymptomView';
import SpecialistRecommendation from '@/components/SpecialistRecommendation';
import { toast } from 'react-hot-toast';

// Define message type to avoid any implicit types
interface Message {
  id: string;
  content: string;
  sender: string;
  createdAt: string;
}

// Mock conversation messages for development
const mockConversation = {
  id: 'conv-1',
  participants: [
    {
      id: '1',
      firstName: 'Jane',
      lastName: 'Cooper',
      role: 'patient' as const,
      profileImage: ''
    },
    {
      id: 'doctor-1',
      firstName: 'Dr. John',
      lastName: 'Smith',
      role: 'doctor' as const,
      profileImage: ''
    }
  ],
  messages: [
    {
      id: 'msg-1',
      content: "Hello Dr. Smith, I've been experiencing headaches for the past few days. They're quite severe in the morning.",
      sender: '1',
      createdAt: '2023-03-10T10:00:00Z'
    },
    {
      id: 'msg-2',
      content: "I'm sorry to hear that, Jane. Can you describe the pain? Is it throbbing or constant? And is it focused on a particular area of your head?",
      sender: 'doctor-1',
      createdAt: '2023-03-10T10:15:00Z'
    },
    {
      id: 'msg-3',
      content: "It's a throbbing pain, mostly around my temples. It gets worse when I move suddenly.",
      sender: '1',
      createdAt: '2023-03-10T10:20:00Z'
    },
    {
      id: 'msg-4',
      content: "Have you been experiencing any other symptoms like sensitivity to light or sound, nausea, or dizziness?",
      sender: 'doctor-1',
      createdAt: '2023-03-10T10:30:00Z'
    },
    {
      id: 'msg-5',
      content: "Yes, I've been quite sensitive to bright lights, and sometimes I feel dizzy when the headache is at its worst.",
      sender: '1',
      createdAt: '2023-03-10T10:40:00Z'
    },
    {
      id: 'msg-6',
      content: "Based on your symptoms, it sounds like you might be experiencing migraines. I'd recommend taking over-the-counter pain medication like ibuprofen when symptoms start, staying in a dark, quiet room during episodes, and keeping a log of when they occur to identify triggers.",
      sender: 'doctor-1',
      createdAt: '2023-03-10T11:00:00Z'
    },
    {
      id: 'msg-7',
      content: "Thank you for the information, I will follow your advice.",
      sender: '1',
      createdAt: '2023-03-10T14:30:00Z'
    }
  ] as Message[],
  createdAt: '2023-03-10T10:00:00Z',
  updatedAt: '2023-03-10T14:30:00Z'
};

export default function ConversationPage() {
  const params = useParams();
  const router = useRouter();
  const conversationId = typeof params.id === 'string' ? params.id : '';
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  // Add new state for structured symptom data
  const [structuredData, setStructuredData] = useState<any>(null);
  const [isLoadingStructuredData, setIsLoadingStructuredData] = useState(false);
  const [showStructuredView, setShowStructuredView] = useState(false);
  
  // Add state for appointment necessity data
  const [appointmentNecessity, setAppointmentNecessity] = useState<any>(null);
  const [loadingNecessity, setLoadingNecessity] = useState(false);
  
  // Animation effect on load
  useEffect(() => {
    setIsVisible(true);
    // Simulate loading for better UX
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  // For now, we're using mock data instead of API calls
  // When API is ready, uncomment this and replace the mock data
  // const { data, error } = useFetch<{ messages: any[] }>(
  //   () => api.messages.getConversationMessages(conversationId)
  // );

  // Use mock data for development
  const conversation = mockConversation;

  // Find patient and doctor in the conversation
  const patient = conversation.participants.find(p => p.role === 'patient');
  const doctor = conversation.participants.find(p => p.role === 'doctor');

  // Scroll to bottom of messages when they change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation.messages]);

  // Format messages by date for grouping
  const formatMessagesByDate = () => {
    const messagesByDate: Record<string, Message[]> = {};
    
    conversation.messages.forEach((message: Message) => {
      const date = new Date(message.createdAt).toDateString();
      if (!messagesByDate[date]) {
        messagesByDate[date] = [];
      }
      messagesByDate[date].push(message);
    });
    
    return messagesByDate;
  };

  // Handle sending a new message
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    
    // In a real app, this would call an API to send the message
    // Using a try/catch block to simulate potential API errors
    try {
      console.log('Sending message:', newMessage);
      
      // For demo purposes, add the message locally
      const newMsg: Message = {
        id: `msg-${conversation.messages.length + 1}`,
        content: newMessage,
        sender: doctor?.id || 'doctor-1',
        createdAt: new Date().toISOString()
      };
      
      // Update the conversation with the new message
      conversation.messages.push(newMsg);
      
      // Clear the input
      setNewMessage('');
      
      // Scroll to bottom to show new message
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      console.error('Error sending message:', err);
      // In a real app, we would show an error toast or message
    }
  };

  // Format time for display
  const formatMessageTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Function to extract structured symptom data
  const handleExtractStructuredData = async () => {
    console.log('Starting structured data extraction');
    setIsLoadingStructuredData(true);
    try {
      // Get conversation messages in the format expected by the API
      const formattedMessages = (mockConversation.messages || []).map(msg => ({
        role: msg.sender === 'doctor-1' ? 'ai' : 'user',
        content: msg.content
      }));
      
      console.log('Conversation data to extract from:', {
        conversationId,
        messageCount: formattedMessages.length,
        firstMessage: formattedMessages[0]?.content.substring(0, 30) + '...',
        lastMessage: formattedMessages[formattedMessages.length - 1]?.content.substring(0, 30) + '...'
      });
      
      // Call the API to extract structured data
      console.log('Calling extractFromConversation API');
      const response = await api.symptomSummaries.extractFromConversation(
        conversationId,
        formattedMessages
      );
      
      console.log('API Response received:', {
        success: response?.success,
        hasData: !!response?.data,
        hasStructuredSummary: !!response?.data?.structuredSummary,
        summaryId: response?.data?.structuredSummary?.id
      });
      
      if (response?.data?.structuredSummary) {
        console.log('Setting structured data:', {
          chiefComplaint: response.data.structuredSummary.chiefComplaint,
          severity: response.data.structuredSummary.severity,
          symptomsCount: response.data.structuredSummary.symptoms?.length || 0
        });
        
        setStructuredData(response.data.structuredSummary);
        setShowStructuredView(true);
      } else {
        console.error('No structured data returned in response', response);
        alert('Could not extract structured data from this conversation.');
      }
    } catch (error) {
      console.error('Error extracting structured data:', error);
      
      if (error.response) {
        console.error('API error response:', {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data
        });
      }
      
      alert('Error extracting structured data. Please try again.');
    } finally {
      console.log('Finishing structured data extraction');
      setIsLoadingStructuredData(false);
    }
  };
  
  // Handle saving doctor notes
  const handleSaveDoctorNotes = async (notes: string) => {
    if (!structuredData?.id) return;
    
    try {
      const response = await api.symptomSummaries.updateDoctorNotes(
        structuredData.id,
        notes
      );
      
      if (response?.data?.updated) {
        alert('Notes saved successfully');
        // Update local state
        setStructuredData({
          ...structuredData,
          doctorNotes: notes
        });
      }
    } catch (error) {
      console.error('Error saving doctor notes:', error);
      alert('Error saving notes. Please try again.');
    }
  };

  // Function to format the participant name
  const formatParticipantName = () => {
    if (!mockConversation?.participants) return 'Conversation';
    
    const patient = mockConversation.participants.find(p => p.role === 'patient');
    if (patient) {
      return `${patient.firstName} ${patient.lastName}`;
    }
    return 'Patient Conversation';
  };

  // Add function to extract appointment necessity assessment
  const handleAnalyzeAppointmentNecessity = async () => {
    if (!conversation || loadingNecessity) return;
    
    setLoadingNecessity(true);
    
    // Get the patient's messages for analysis
    const patientMessages = conversation.messages
      .filter(m => m.sender !== 'doctor-1')
      .map(m => m.content)
      .join('\n');
    
    console.log('Starting appointment necessity analysis');
    
    try {
      const response = await api.post('/analysis/appointment-necessity', {
        patientText: patientMessages,
        includeReasoning: true
      });
      
      if (response.data) {
        setAppointmentNecessity(response.data);
        console.log('Appointment necessity analysis complete:', response.data);
      }
    } catch (error) {
      console.error('Error analyzing appointment necessity:', error);
      // Show error message to doctor
      toast.error('Unable to analyze appointment necessity at this time');
    } finally {
      setLoadingNecessity(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen flex flex-col bg-gradient-to-br from-[#f0f9ff] to-[#e0f2fe] p-4 animate-pulse">
        <div className="bg-white rounded-lg shadow-md p-4 mb-4">
          <div className="flex items-center">
            <div className="w-10 h-10 rounded-full bg-[#bae6fd]"></div>
            <div className="ml-4">
              <div className="h-4 w-32 bg-[#bae6fd] rounded"></div>
              <div className="h-3 w-24 bg-[#e0f2fe] rounded mt-2"></div>
            </div>
          </div>
        </div>
        <div className="flex-1 bg-white rounded-lg shadow-md p-4 mb-4">
          <div className="h-4 w-full bg-[#e0f2fe] rounded mb-8"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                <div className={`rounded-lg p-3 max-w-xs ${i % 2 === 0 ? 'bg-[#e0f2fe]' : 'bg-[#bae6fd]'}`}>
                  <div className="h-4 w-32 bg-white bg-opacity-50 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-md p-2">
          <div className="h-10 bg-[#e0f2fe] rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-[#f0f9ff] to-[#e0f2fe] p-4">
        <div className="bg-white rounded-lg shadow-md p-6 max-w-md w-full">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-[#0c4a6e] mb-2">Error Loading Conversation</h3>
            <p className="text-[#64748b] mb-4">We couldn't load this conversation. Please try again later.</p>
            <button
              onClick={() => router.push('/dashboard/messages')}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#0284c7] hover:to-[#0c4a6e] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0ea5e9]"
            >
              Back to Messages
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`h-screen flex flex-col bg-gradient-to-br from-[#f0f9ff] to-[#e0f2fe] transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <span className="inline-block h-10 w-10 rounded-full overflow-hidden bg-gradient-to-r from-[#e0f2fe] to-[#bae6fd] text-[#0284c7] flex items-center justify-center">
                {patient ? (
                  patient.profileImage ? (
                    <img src={patient.profileImage} alt={`${patient.firstName} ${patient.lastName}`} className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-medium">
                      {patient.firstName?.[0]}{patient.lastName?.[0]}
                    </span>
                  )
                ) : (
                  <svg className="h-full w-full text-[#0284c7]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                )}
              </span>
            </div>
            <div className="ml-4">
              <h3 className="text-base font-medium text-[#0c4a6e]">
                {patient ? `${patient.firstName} ${patient.lastName}` : 'Unknown Patient'}
              </h3>
              <p className="text-sm text-[#64748b]">
                {conversation.messages.length} messages
              </p>
            </div>
          </div>
          <div>
            <Link
              href="/dashboard/messages"
              className="mr-2 inline-flex items-center px-3 py-1.5 border border-[#e0f2fe] shadow-sm text-xs font-medium rounded-md text-[#0284c7] bg-white hover:bg-[#f0f9ff] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0ea5e9] transition-colors duration-200"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </Link>
            <Link
              href={`/dashboard/patients/${patient?.id}`}
              className="inline-flex items-center px-3 py-1.5 border border-transparent shadow-sm text-xs font-medium rounded-md text-white bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#0284c7] hover:to-[#0c4a6e] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0ea5e9] transition-colors duration-200"
            >
              View Patient
            </Link>
          </div>
        </div>
      </div>
      
      {/* Add a button to toggle between chat view and structured view */}
      <div className="bg-white border-b border-gray-200 p-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            {isLoading ? 'Loading...' : formatParticipantName()}
          </h1>
        </div>
        <div className="flex space-x-2">
          {showStructuredView ? (
            <button
              onClick={() => setShowStructuredView(false)}
              className="px-3 py-2 bg-gray-100 text-gray-800 rounded hover:bg-gray-200"
            >
              View Chat
            </button>
          ) : (
            <button
              onClick={handleExtractStructuredData}
              disabled={isLoadingStructuredData}
              className={`px-3 py-2 ${isLoadingStructuredData 
                ? 'bg-blue-300 cursor-not-allowed' 
                : 'bg-blue-600 hover:bg-blue-700'} text-white rounded`}
            >
              {isLoadingStructuredData ? 'Extracting...' : 'Extract Structured Data'}
            </button>
          )}
          
          <button
            onClick={handleAnalyzeAppointmentNecessity}
            disabled={loadingNecessity}
            className="px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700 flex items-center"
          >
            {loadingNecessity ? 'Analyzing...' : 'Analyze Appointment Necessity'}
          </button>
        </div>
      </div>
      
      {/* Show either structured view or chat */}
      {showStructuredView && structuredData ? (
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
          <div className="mb-8">
            <h3 className="text-lg font-medium mb-4">Structured Patient Data</h3>
            <StructuredSymptomView 
              data={structuredData} 
              onAddNote={handleSaveDoctorNotes}
            />
          </div>
          
          {appointmentNecessity && (
            <div className="mb-8">
              <h3 className="text-lg font-medium mb-4">Specialist Recommendation</h3>
              <SpecialistRecommendation
                recommendedSpecialty={appointmentNecessity.recommendedSpecialty}
                alternateSpecialties={appointmentNecessity.alternateSpecialties}
                recommendedTimeframe={appointmentNecessity.recommendedTimeframe}
                urgencyLevel={appointmentNecessity.urgencyLevel}
                confidence={appointmentNecessity.confidenceScore}
                symptoms={appointmentNecessity.patientContext.symptoms}
                riskFactors={appointmentNecessity.patientContext.riskFactors}
                chronicConditions={appointmentNecessity.patientContext.chronicConditions}
                suggestedPreparation={appointmentNecessity.suggestedPreparation}
              />
              {appointmentNecessity.reasoning && (
                <div className="mt-4 p-4 bg-gray-50 rounded-md border border-gray-200">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">AI Reasoning</h4>
                  <p className="text-sm text-gray-600">{appointmentNecessity.reasoning}</p>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        // Existing chat view
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
          {/* Development indicator - only visible in development */}
          {process.env.NODE_ENV !== 'production' && (
            <div className="mb-4 p-2 bg-yellow-50 border border-yellow-200 rounded-lg text-xs text-yellow-800">
              <div className="flex items-center">
                <svg className="w-4 h-4 mr-1 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Using mock conversation data for development. API integration is not active.</span>
              </div>
            </div>
          )}
          
          {Object.entries(formatMessagesByDate()).map(([date, messages]) => (
            <div key={date} className="mb-6">
              <div className="relative flex items-center">
                <div className="flex-grow border-t border-[#e0f2fe]"></div>
                <div className="mx-4 flex-shrink-0">
                  <span className="bg-white px-3 py-1 text-sm text-[#64748b] rounded-full shadow-sm">
                    {new Date(date).toDateString() === new Date().toDateString() 
                      ? 'Today' 
                      : new Date(date).toDateString() === new Date(Date.now() - 86400000).toDateString()
                        ? 'Yesterday'
                        : new Intl.DateTimeFormat('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(date))}
                  </span>
                </div>
                <div className="flex-grow border-t border-[#e0f2fe]"></div>
              </div>
              
              {messages.map((message: Message) => {
                const isDoctor = message.sender === doctor?.id;
                return (
                  <div 
                    key={message.id} 
                    className={`flex ${isDoctor ? 'justify-start' : 'justify-end'} mb-4`}
                  >
                    <div 
                      className={`rounded-lg p-3 max-w-xs lg:max-w-md shadow-sm ${
                        isDoctor 
                          ? 'bg-gradient-to-r from-[#e0f2fe] to-[#bae6fd] text-[#0c4a6e]' 
                          : 'bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] text-white'
                      } transform transition-all duration-200 hover:scale-[1.02]`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <p className={`text-xs mt-1 text-right ${isDoctor ? 'text-[#64748b]' : 'text-[#e0f2fe]'}`}>
                        {formatMessageTime(message.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      )}
      
      {/* Message input (only show when in chat view) */}
      {!showStructuredView && (
        <div className="bg-white border-t border-gray-200 p-4">
          <form onSubmit={handleSendMessage} className="flex items-center">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 border-0 focus:ring-0 focus:outline-none text-[#0c4a6e] placeholder-[#94a3b8] bg-[#f0f9ff] rounded-l-lg p-3"
            />
            <button
              type="submit"
              disabled={!newMessage.trim()}
              className={`
                p-3 rounded-r-lg focus:outline-none transition-colors duration-200
                ${newMessage.trim() 
                  ? 'bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] text-white hover:from-[#0284c7] hover:to-[#0c4a6e]' 
                  : 'bg-[#e0f2fe] text-[#94a3b8]'
                }
              `}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </div>
  );
} 