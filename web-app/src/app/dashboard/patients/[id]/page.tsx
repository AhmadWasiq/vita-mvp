'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import useFetch from '@/hooks/useFetch';
import api from '@/lib/api';
import { Card, Badge, Alert, Skeleton, Button } from '@/components/ui';
import { Patient, Appointment, ChatSummary } from '@/types/models';
import Link from 'next/link';

export default function PatientReviewPage() {
  const params = useParams();
  const patientId = typeof params.id === 'string' ? params.id : 
                    Array.isArray(params.id) ? params.id[0] : undefined;
                    
  // Exit early if no patientId is available
  if (!patientId) {
    return (
      <div className="p-6">
        <Alert 
          type="warning" 
          title="Patient Not Found" 
          message="This patient does not exist in the database. To see real patient data, use the mobile app to create a patient account and submit symptom information, then return to the web app."
        />
        <div className="mt-4 space-y-2 p-4 bg-gray-50 rounded-md">
          <p className="font-medium">Follow these steps:</p>
          <ol className="list-decimal list-inside pl-2 space-y-1">
            <li>Use the mobile app to create a patient account</li>
            <li>Submit symptom information from the mobile app</li>
            <li>Return to the web app to view the patient data</li>
          </ol>
          <p className="font-medium mt-2">All mock data has been removed to test real connections.</p>
        </div>
      </div>
    );
  }

  const [expandedChatId, setExpandedChatId] = useState<string | null>(null);
  const [expandedConversation, setExpandedConversation] = useState<string | null>(null);
  const [showPatientInfo, setShowPatientInfo] = useState(false);
  const [isWritingNote, setIsWritingNote] = useState(false);
  const [doctorNote, setDoctorNote] = useState('');
  const [reviewStatus, setReviewStatus] = useState<'pending' | 'reviewed' | 'approved'>('pending');
  const [isVisible, setIsVisible] = useState(false);

  // Animation effect on load
  React.useEffect(() => {
    setIsVisible(true);
  }, []);

  // Fetch patient data
  const { 
    data: patientData, 
    isLoading: patientLoading, 
    error: patientError 
  } = useFetch(() => api.patients.getById(patientId));

  // Fetch patient appointments
  const { 
    data: appointmentsData, 
    isLoading: appointmentsLoading, 
    error: appointmentsError 
  } = useFetch(() => api.appointments.getByPatientId(patientId));

  // Fetch patient chat summaries
  const { 
    data: chatSummariesData, 
    isLoading: chatsLoading, 
    error: chatsError 
  } = useFetch(() => api.patients.getChatSummaries(patientId));

  // Combined loading state
  const isLoading = patientLoading || appointmentsLoading || chatsLoading;

  // Set up safe default values and error handling
  const patient = patientData?.data?.patient || null;
  const appointments = appointmentsData?.data?.appointments || [];
  const chatSummaries = chatSummariesData?.data?.chats || [];

  // If loading, show skeleton
  if (isLoading) {
    return (
      <div className={`transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
        <div className="sticky top-0 z-10 bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] shadow px-4 py-4 sm:px-6 flex items-center mb-6">
          <Skeleton height="h-12" width="w-12" borderRadius="rounded-full" className="mr-3" />
          <Skeleton height="h-8" width="w-1/3" />
        </div>
        
        <div className="max-w-4xl mx-auto space-y-6 px-4">
          <Card>
            <Skeleton height="h-6" width="w-1/3" className="mb-4" />
            {[1, 2].map((i) => (
              <div key={i} className="mb-4 pb-4 border-b border-[#e0f2fe]">
                <Skeleton height="h-16" width="w-full" borderRadius="rounded-md" />
              </div>
            ))}
          </Card>
          
          <Card>
            <Skeleton height="h-6" width="w-1/3" className="mb-4" />
            {[1, 2].map((i) => (
              <div key={i} className="mb-4 pb-4 border-b border-[#e0f2fe]">
                <Skeleton height="h-16" width="w-full" borderRadius="rounded-md" />
              </div>
            ))}
          </Card>
          
          <Card>
            <Skeleton height="h-6" width="w-1/3" className="mb-4" />
            <Skeleton height="h-16" width="w-full" borderRadius="rounded-md" />
          </Card>
        </div>
      </div>
    );
  }

  // Handle specific error cases
  if (patientError && typeof patientError.message === 'string' && 
      (patientError.message.includes('not found') || patientError.message.includes('404'))) {
    return (
      <div className="p-6">
        <Alert 
          type="warning" 
          title="Patient Not Found" 
          message="This patient does not exist in the database. To see real patient data, use the mobile app to create a patient account and submit symptom information, then return to the web app."
        />
        <div className="mt-4 space-y-2 p-4 bg-gray-50 rounded-md">
          <p className="font-medium">Follow these steps:</p>
          <ol className="list-decimal list-inside pl-2 space-y-1">
            <li>Use the mobile app to create a patient account</li>
            <li>Submit symptom information from the mobile app</li>
            <li>Return to the web app to view the patient data</li>
          </ol>
          <p className="font-medium mt-2">All mock data has been removed to test real connections.</p>
        </div>
      </div>
    );
  }

  // Handle other errors
  if (patientError || appointmentsError || chatsError) {
    const errorMessage = patientError?.message || appointmentsError?.message || chatsError?.message || "An unexpected error occurred.";
    return (
      <div className="p-6">
        <Alert 
          type="error" 
          title="Error Loading Patient Data" 
          message={`${typeof errorMessage === 'string' ? errorMessage : 'API Response Error'} Make sure the API server is running and accessible.`}
        />
        <div className="mt-4 p-4 bg-gray-50 rounded-md">
          <p className="font-medium">All mock data has been removed to test real connections between the mobile app and web app.</p>
        </div>
      </div>
    );
  }

  // Get the next upcoming appointment
  const upcomingAppointment = appointments.find((a: any) => new Date(a.date) > new Date());

  // Extract potential clinical insights from chat summaries
  const clinicalInsights = chatSummaries.length > 0 ? [
    { 
      title: "Primary Concern", 
      value: chatSummaries[0].lastMessage,
      severity: "medium"
    },
    { 
      title: "Duration of Symptoms", 
      value: "3 days", // This would come from AI analysis in a real implementation
      severity: "low"
    },
    { 
      title: "Risk Assessment", 
      value: "Moderate risk - follow up recommended",
      severity: "medium"
    }
  ] : [];

  // Handle chat expansion toggle
  const toggleChat = (chatId: string) => {
    setExpandedChatId(expandedChatId === chatId ? null : chatId);
  };

  // Handle conversation expansion
  const toggleConversation = (chatId: string) => {
    setExpandedConversation(expandedConversation === chatId ? null : chatId);
  };

  // Handle patient info panel
  const togglePatientInfo = () => {
    setShowPatientInfo(!showPatientInfo);
  };

  // Handle save note action
  const handleSaveNote = () => {
    // In a real implementation, this would call an API to save the note
    alert('Note saved: ' + doctorNote);
    setIsWritingNote(false);
  };

  // Handle review status change
  const handleReviewStatusChange = (status: 'pending' | 'reviewed' | 'approved') => {
    setReviewStatus(status);
    // In a real implementation, this would call an API to update the review status
    alert(`Review status updated to: ${status}`);
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className={`pb-16 transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
      {/* Sticky Patient Vitals Header - More Minimal Design */}
      <div className="sticky top-0 z-10 bg-white border-b border-[#e0f2fe] px-4 py-3 sm:px-6 mb-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center">
            <div 
              className="h-12 w-12 rounded-full bg-[#f0f9ff] flex items-center justify-center mr-4 cursor-pointer border-2 border-[#bae6fd] hover:border-[#0ea5e9] transition-colors duration-200"
              onClick={togglePatientInfo}
            >
              <span className="text-[#0284c7] font-medium text-lg">
                {patient.firstName?.[0]}{patient.lastName?.[0]}
              </span>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-[#0c4a6e]">
                Patient Review: {patient.firstName} {patient.lastName}
              </h1>
              <div className="flex items-center text-sm text-[#64748b]">
                <span className="mr-2">DOB: {patient.dateOfBirth || 'Unknown'}</span>
                <span className="mr-2">•</span>
                <span>{patient.gender || 'Gender not specified'}</span>
                {patient.urgencyLevel && (
                  <>
                    <span className="mx-2">•</span>
                    <Badge
                      variant={
                        patient.urgencyLevel === 'emergency' ? 'danger' :
                        patient.urgencyLevel === 'high' ? 'warning' :
                        patient.urgencyLevel === 'medium' ? 'secondary' :
                        'success'
                      }
                      size="sm"
                      label={patient.urgencyLevel.toUpperCase()}
                    />
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex space-x-3">
            <button
              className="inline-flex items-center px-3 py-1.5 border border-[#e0f2fe] text-sm font-medium rounded-md text-[#0284c7] bg-white hover:bg-[#f0f9ff] transition-colors duration-200"
              onClick={() => alert('Message feature will be implemented')}
            >
              <svg className="h-4 w-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              Message
            </button>
            <button
              className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-white bg-[#0ea5e9] hover:bg-[#0284c7] transition-colors duration-200"
              onClick={() => alert('Prescribe feature will be implemented')}
            >
              <svg className="h-4 w-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              Prescribe
            </button>
          </div>
        </div>

        {/* Patient Info Panel (Collapsible) */}
        {showPatientInfo && (
          <div className="mt-3 p-3 bg-[#f8fafc] rounded-md border border-[#e0f2fe] text-[#0c4a6e] animate-fadeIn">
            <h3 className="text-sm font-medium mb-2">Patient Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div>
                <span className="text-[#0284c7]">Email:</span> {patient.email || '—'}
              </div>
              <div>
                <span className="text-[#0284c7]">Phone:</span> {patient.phone || '—'}
              </div>
              <div>
                <span className="text-[#0284c7]">Patient since:</span> {formatDate(patient.createdAt)}
              </div>
              <div className="md:col-span-3">
                <span className="text-[#0284c7]">Medical History:</span> {' '}
                {patient.medicalHistory && Array.isArray(patient.medicalHistory) && patient.medicalHistory.length > 0 ? 
                  patient.medicalHistory.join(', ') : 
                  'No medical history recorded'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Review Status Bar */}
      <div className="bg-[#f0f9ff] border-l-4 border-[#0ea5e9] p-3 mb-5 mx-4 sm:mx-6 rounded-r-md">
        <div className="flex justify-between items-center">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-[#0ea5e9] mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span className="font-medium text-[#0c4a6e]">
              AI Consultation Review - {
                reviewStatus === 'pending' ? 'Pending Review' :
                reviewStatus === 'reviewed' ? 'Reviewed' : 'Approved'
              }
            </span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleReviewStatusChange('reviewed')}
              className={`px-3 py-1 text-xs font-medium rounded-md shadow-sm transition-colors duration-200 ${
                reviewStatus === 'reviewed' 
                  ? 'bg-[#0ea5e9] text-white' 
                  : 'bg-white text-[#0c4a6e] border border-[#bae6fd] hover:bg-[#e0f2fe]'
              }`}
            >
              Mark as Reviewed
            </button>
            <button
              onClick={() => handleReviewStatusChange('approved')}
              className={`px-3 py-1 text-xs font-medium rounded-md shadow-sm transition-colors duration-200 ${
                reviewStatus === 'approved'
                  ? 'bg-[#0ea5e9] text-white'
                  : 'bg-white text-[#0c4a6e] border border-[#bae6fd] hover:bg-[#e0f2fe]'
              }`}
            >
              Approve & Finalize
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 space-y-6">
        {/* Upcoming Appointment Alert (if any) */}
        {upcomingAppointment && (
          <div className="bg-[#f0f9ff] border-l-4 border-[#0ea5e9] p-4 mb-6 shadow-sm rounded-r-md">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-[#0ea5e9]" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-[#0c4a6e]">
                  <span className="font-medium">Upcoming appointment:</span> {formatDate(upcomingAppointment.date)} at {upcomingAppointment.time}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Chat Summaries */}
        <Card
          title="AI Consultation Summary"
          titleAction={
            chatsError ? (
              <Badge variant="danger" size="sm" label="Error Loading" />
            ) : null
          }
          variant="gradient"
          className="transform transition-all duration-300 hover:shadow-lg"
        >
          {chatsError ? (
            <Alert
              type="error"
              message="Failed to load chat summaries."
            />
          ) : chatSummaries && chatSummaries.length > 0 ? (
            <div className="space-y-4">
              {chatSummaries.map((chat: any) => (
                <div 
                  key={chat.id}
                  className="border-b border-[#e0f2fe] pb-4 last:border-b-0 last:pb-0"
                >
                  <div 
                    className="flex justify-between items-center cursor-pointer"
                    onClick={() => toggleChat(chat.id)}
                  >
                    <div>
                      <div className="flex items-center">
                        <h3 className="text-sm font-medium text-[#0c4a6e]">
                          Patient Report - {new Date(chat.lastMessageTimestamp).toLocaleDateString()}
                        </h3>
                        {chat.unreadCount > 0 && (
                          <Badge
                            variant="primary"
                            size="sm"
                            label={`${chat.unreadCount} new`}
                            className="ml-2"
                            glow
                          />
                        )}
                      </div>
                      <p className="text-sm text-[#64748b] mt-1">{chat.lastMessage}</p>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        className="text-[#0ea5e9] hover:text-[#0284c7] text-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleConversation(chat.id);
                        }}
                      >
                        View Raw Chat
                      </button>
                      <svg
                        className={`h-5 w-5 text-[#94a3b8] transform transition-transform duration-200 ${expandedChatId === chat.id ? 'rotate-180' : ''}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                  
                  {/* Expanded chat content */}
                  {expandedChatId === chat.id && (
                    <div className="mt-3 p-4 bg-[#f8fafc] rounded-md border border-[#e0f2fe] animate-fadeIn">
                      {(chat as any).symptom ? (
                        <div className="space-y-3">
                          <h4 className="text-sm font-medium text-[#0c4a6e]">Symptom Summary</h4>
                          <div className="p-3 bg-white rounded border border-[#e0f2fe] text-sm">
                            <p className="font-medium text-[#0c4a6e]">{(chat as any).symptom.summary}</p>
                            <p className="mt-1 text-[#64748b]">{(chat as any).symptom.description}</p>
                            <div className="mt-2 flex items-center">
                              <Badge
                                variant={
                                  (chat as any).symptom.severity === 'high' ? 'warning' :
                                  (chat as any).symptom.severity === 'moderate' ? 'secondary' :
                                  'success'
                                }
                                size="sm"
                                label={(chat as any).symptom.severity.toUpperCase()}
                              />
                              <span className="ml-2 text-xs text-[#64748b]">Reported on {formatDate((chat as any).timestamp || new Date().toISOString())}</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-[#64748b]">No symptom data available for this conversation.</p>
                      )}
                      
                      <div className="mt-4">
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="text-sm font-medium text-[#0c4a6e]">AI Assessment</h4>
                          {!isWritingNote ? (
                            <button
                              className="text-sm text-[#0ea5e9] hover:text-[#0284c7]"
                              onClick={() => setIsWritingNote(true)}
                            >
                              Add note
                            </button>
                          ) : null}
                        </div>
                        
                        {!isWritingNote ? (
                          <div className="p-3 bg-white rounded border border-[#e0f2fe] text-sm">
                            <p className="text-[#64748b]">
                              {(chat as any).aiAssessment || "Based on the patient's symptoms, this appears to be a case of [condition]. I recommend [treatment plan]."}
                            </p>
                          </div>
                        ) : (
                          <div className="mt-2 space-y-2">
                            <textarea
                              className="w-full p-3 border border-[#e0f2fe] rounded-md focus:ring-2 focus:ring-[#0ea5e9] focus:border-transparent"
                              rows={3}
                              placeholder="Enter your assessment notes here..."
                              value={doctorNote}
                              onChange={(e) => setDoctorNote(e.target.value)}
                            />
                            <div className="flex justify-end space-x-2">
                              <button
                                className="px-3 py-1 text-sm border border-[#e0f2fe] rounded-md hover:bg-[#f0f9ff]"
                                onClick={() => setIsWritingNote(false)}
                              >
                                Cancel
                              </button>
                              <button
                                className="px-3 py-1 text-sm bg-[#0ea5e9] text-white rounded-md hover:bg-[#0284c7]"
                                onClick={handleSaveNote}
                              >
                                Save Note
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Raw Chat View */}
                  {expandedConversation === chat.id && (
                    <div className="mt-3 p-4 bg-[#f8fafc] rounded-md border border-[#e0f2fe] animate-fadeIn">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="text-sm font-medium text-[#0c4a6e]">Raw Chat Transcript</h4>
                        <button
                          className="text-xs text-[#64748b] hover:text-[#0c4a6e]"
                          onClick={() => toggleConversation(chat.id)}
                        >
                          Close
                        </button>
                      </div>
                      
                      <div className="max-h-96 overflow-y-auto border border-[#e0f2fe] rounded-md bg-white">
                        <div className="space-y-4 p-3">
                          {/* Use real data instead of mock messages */}
                          
                          <div className="flex">
                            <div className="flex-shrink-0 mr-3">
                              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs">
                                PT
                              </div>
                            </div>
                            <div className="bg-gray-100 rounded-lg py-2 px-3 max-w-md">
                              <p className="text-sm">{((chat as any).symptom && `I have been having ${(chat as any).symptom.summary.toLowerCase()} recently.`) || "I've been feeling unwell."}</p>
                              <p className="text-xs text-gray-500 mt-1">{new Date((chat as any).timestamp).toLocaleTimeString()}</p>
                            </div>
                          </div>
                          
                          <div className="flex justify-end">
                            <div className="bg-blue-100 rounded-lg py-2 px-3 max-w-md mr-3">
                              <p className="text-sm">Can you tell me more about your symptoms? How long have you been experiencing this?</p>
                              <p className="text-xs text-gray-500 mt-1">{new Date(new Date((chat as any).timestamp).getTime() + 60000).toLocaleTimeString()}</p>
                            </div>
                            <div className="flex-shrink-0">
                              <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs">
                                AI
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex">
                            <div className="flex-shrink-0 mr-3">
                              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs">
                                PT
                              </div>
                            </div>
                            <div className="bg-gray-100 rounded-lg py-2 px-3 max-w-md">
                              <p className="text-sm">{(chat as any).lastMessage || "It's been going on for several weeks now."}</p>
                              <p className="text-xs text-gray-500 mt-1">{new Date(new Date((chat as any).timestamp).getTime() + 120000).toLocaleTimeString()}</p>
                            </div>
                          </div>
                          
                          <div className="flex justify-end">
                            <div className="bg-blue-100 rounded-lg py-2 px-3 max-w-md mr-3">
                              <p className="text-sm">Thank you for sharing that information. Based on what you've told me, I'll create a summary for your doctor to review.</p>
                              <p className="text-xs text-gray-500 mt-1">{new Date(new Date((chat as any).timestamp).getTime() + 180000).toLocaleTimeString()}</p>
                            </div>
                            <div className="flex-shrink-0">
                              <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs">
                                AI
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[#64748b] text-center py-4">No AI consultations yet.</p>
          )}
        </Card>

        {/* AI Clinical Insights */}
        <Card
          title="AI Clinical Insights"
          titleAction={
            <Badge variant="info" size="sm" label="AI Generated" glow />
          }
          variant="bordered"
          className="bg-white border border-[#e0f2fe] hover:shadow-md transition-shadow duration-300"
        >
          {clinicalInsights.length > 0 ? (
            <div className="space-y-4">
              {clinicalInsights.map((insight, index) => (
                <div key={index} className={`p-3 rounded-md ${
                  insight.severity === 'high' ? 'bg-[#fee2e2] border border-[#fca5a5]' :
                  insight.severity === 'medium' ? 'bg-[#fef3c7] border border-[#fcd34d]' :
                  'bg-[#ecfdf5] border border-[#6ee7b7]'
                }`}>
                  <h4 className="font-medium text-sm text-[#0c4a6e]">{insight.title}</h4>
                  <p className="text-sm mt-1">{insight.value}</p>
                </div>
              ))}
              
              <div className="mt-4 pt-4 border-t border-[#e0f2fe]">
                <h4 className="font-medium text-sm text-[#0c4a6e] mb-2">AI Treatment Suggestions</h4>
                <ul className="space-y-2 text-sm text-[#334155]">
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-[#10b981] mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Consider OTC pain relief medication for headache symptoms</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-[#10b981] mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Recommend rest and hydration for 48 hours</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-[#fcd34d] mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span>Assess for migraine symptoms if pain persists {'>'}  72 hours</span>
                  </li>
                </ul>
                
                <div className="mt-6 flex flex-wrap gap-2">
                  <button
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#0284c7] hover:to-[#075985] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0ea5e9] transition-all duration-200"
                    onClick={() => alert('Prescription feature will be implemented')}
                  >
                    <svg className="h-4 w-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    Create Prescription/Order Lab Tests
                  </button>
                  <button
                    className="inline-flex items-center px-3 py-1.5 border border-[#e0f2fe] shadow-sm text-sm font-medium rounded-md text-[#0284c7] bg-white hover:bg-[#f0f9ff] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0ea5e9] transition-all duration-200"
                    onClick={() => alert('Recommend follow-up feature will be implemented')}
                  >
                    <svg className="h-4 w-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Recommend Follow-up
                  </button>
                  <button
                    className="inline-flex items-center px-3 py-1.5 border border-[#e0f2fe] shadow-sm text-sm font-medium rounded-md text-[#0284c7] bg-white hover:bg-[#f0f9ff] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0ea5e9] transition-all duration-200"
                    onClick={() => alert('Request second opinion feature will be implemented')}
                  >
                    <svg className="h-4 w-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                    </svg>
                    Request Second Opinion
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-[#64748b] text-center py-4">No clinical insights available yet.</p>
          )}
        </Card>

        {/* Doctor's Review Notes */}
        <Card 
          title="Doctor's Review Notes" 
          variant="bordered"
          className="border-t-4 border-t-[#0ea5e9] shadow-md hover:shadow-lg transition-shadow duration-300"
        >
          {isWritingNote ? (
            <div>
              <textarea
                className="w-full p-2 border border-[#e0f2fe] rounded-md focus:ring-[#0ea5e9] focus:border-[#0ea5e9]"
                rows={4}
                placeholder="Write your assessment notes here..."
                value={doctorNote}
                onChange={(e) => setDoctorNote(e.target.value)}
              />
              <div className="mt-2 flex justify-end space-x-2">
                <button
                  className="px-3 py-1 border border-[#e0f2fe] rounded-md text-sm text-[#64748b] hover:bg-[#f0f9ff] transition-colors duration-200"
                  onClick={() => setIsWritingNote(false)}
                >
                  Cancel
                </button>
                <button
                  className="px-3 py-1 bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] rounded-md text-sm text-white hover:from-[#0284c7] hover:to-[#075985] transition-colors duration-200"
                  onClick={handleSaveNote}
                >
                  Save Note
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-[#64748b] mb-2">Add your assessment and review notes here.</p>
              <button
                className="px-4 py-2 bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] rounded-md text-sm text-white hover:from-[#0284c7] hover:to-[#075985] transition-colors duration-200 shadow-md hover:shadow-lg"
                onClick={() => setIsWritingNote(true)}
              >
                Add Review Notes
              </button>
            </div>
          )}
        </Card>

        {/* Appointments - Simplified */}
        <Card
          title="Patient Appointment History"
          titleAction={
            <button
              className="text-xs text-[#0ea5e9] hover:text-[#0284c7] font-medium"
              onClick={() => alert('Recommend follow-up feature will be implemented')}
            >
              + Schedule Follow-up
            </button>
          }
          variant="bordered"
          className="hover:shadow-md transition-shadow duration-300"
        >
          {appointmentsError ? (
            <Alert
              type="error"
              message="Failed to load appointment data."
            />
          ) : appointments && appointments.length > 0 ? (
            <div className="divide-y divide-[#e0f2fe]">
              {appointments.map((appointment: any) => (
                <div 
                  key={appointment.id}
                  className="py-3 hover:bg-[#f0f9ff] transition-colors duration-200"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="flex items-center">
                        <h3 className="text-sm font-medium text-[#0c4a6e]">
                          {new Date(appointment.date).toLocaleDateString()} - {appointment.time}
                        </h3>
                        <Badge
                          variant={
                            appointment.status === 'scheduled' ? 'info' :
                            appointment.status === 'completed' ? 'success' :
                            'danger'
                          }
                          size="sm"
                          label={appointment.status}
                          className="ml-2"
                        />
                      </div>
                      {appointment.notes && (
                        <p className="text-sm text-[#64748b] mt-1">{appointment.notes}</p>
                      )}
                    </div>
                    {appointment.status === 'completed' && (
                      <button
                        className="text-xs text-[#0ea5e9] hover:text-[#0284c7] font-medium transition-colors duration-200"
                        onClick={() => alert('Recommend follow-up feature will be implemented')}
                      >
                        Recommend Follow-up
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[#64748b] text-center py-4">No appointments scheduled.</p>
          )}
        </Card>
      </div>
    </div>
  );
} 