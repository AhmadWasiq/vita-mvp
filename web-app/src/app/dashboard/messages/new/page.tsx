'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import api from '@/lib/api';
import { Patient } from '@/types/models';

// Mock data for initial development (will be replaced with API data)
const mockPatients = [
  {
    id: '1',
    email: 'jane@example.com',
    firstName: 'Jane',
    lastName: 'Cooper',
    role: 'patient' as const,
    gender: 'female' as const,
    dateOfBirth: '1990-05-15',
    createdAt: '2023-01-15T08:30:00Z',
    updatedAt: '2023-03-10T14:22:00Z'
  },
  {
    id: '2',
    email: 'john@example.com',
    firstName: 'John',
    lastName: 'Smith',
    role: 'patient' as const,
    gender: 'male' as const,
    dateOfBirth: '1985-11-23',
    createdAt: '2023-02-05T10:15:00Z',
    updatedAt: '2023-03-09T16:45:00Z'
  },
  {
    id: '3',
    email: 'emily@example.com',
    firstName: 'Emily',
    lastName: 'Davis',
    role: 'patient' as const,
    gender: 'female' as const,
    dateOfBirth: '1992-08-11',
    createdAt: '2023-01-20T09:45:00Z',
    updatedAt: '2023-03-08T11:30:00Z'
  },
  {
    id: '4',
    email: 'michael@example.com',
    firstName: 'Michael',
    lastName: 'Wilson',
    role: 'patient' as const,
    gender: 'male' as const,
    dateOfBirth: '1980-04-19',
    createdAt: '2023-02-18T13:20:00Z',
    updatedAt: '2023-03-07T15:10:00Z'
  },
  {
    id: '5',
    email: 'sarah@example.com',
    firstName: 'Sarah',
    lastName: 'Brown',
    role: 'patient' as const,
    gender: 'female' as const,
    dateOfBirth: '1995-12-03',
    createdAt: '2023-03-01T11:05:00Z',
    updatedAt: '2023-03-05T10:50:00Z'
  }
] as Patient[];

export default function NewMessagePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patientIdParam = searchParams.get('patientId');
  
  // We'll use these hooks with real API when endpoints are ready
  // const { data: patients, isLoading: isLoadingPatients } = useFetch<{data: Patient[]}>(api.patients.getAll);
  
  // For now, we'll use mock data
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(patientIdParam);
  const [messageText, setMessageText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  const patients = mockPatients;
  
  // If patient ID is provided in URL, set it as selected
  useEffect(() => {
    if (patientIdParam) {
      setSelectedPatientId(patientIdParam);
    }
  }, [patientIdParam]);
  
  // Filter patients based on search term
  const filteredPatients = patients.filter(patient => {
    const fullName = `${patient.firstName} ${patient.lastName}`.toLowerCase();
    return fullName.includes(searchTerm.toLowerCase()) || 
           patient.email.toLowerCase().includes(searchTerm.toLowerCase());
  });
  
  // Get selected patient details
  const selectedPatient = selectedPatientId 
    ? patients.find(p => p.id === selectedPatientId) 
    : null;
  
  // Function to handle message sending
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedPatientId || !messageText.trim()) return;
    
    // In a real implementation, this would call the API to create a new conversation
    // and then redirect to that conversation
    // api.messages.startConversation(selectedPatientId, messageText).then(res => {
    //   router.push(`/dashboard/messages/${res.data.conversationId}`);
    // });
    
    console.log(`Sending message to patient ${selectedPatientId}: ${messageText}`);
    
    // For mock implementation, redirect to messages page
    router.push('/dashboard/messages');
  };
  
  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
        <div className="bg-white shadow overflow-hidden sm:rounded-lg p-4">
          <div className="h-64 bg-gray-100 rounded"></div>
        </div>
      </div>
    );
  }
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">New Message</h1>
        <Link
          href="/dashboard/messages"
          className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Cancel
        </Link>
      </div>
      
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">Send a message to a patient</h3>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">Select a patient and compose your message</p>
        </div>
        
        <div className="border-t border-gray-200 px-4 py-5 sm:px-6">
          {!selectedPatient ? (
            <>
              <div className="mb-4">
                <label htmlFor="patient-search" className="block text-sm font-medium text-gray-700">
                  Select a patient
                </label>
                <div className="mt-1 relative">
                  <input
                    type="text"
                    id="patient-search"
                    placeholder="Search patients by name or email..."
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </div>
              
              <div className="mt-6">
                <ul role="list" className="divide-y divide-gray-200 max-h-60 overflow-y-auto">
                  {filteredPatients.length > 0 ? filteredPatients.map((patient) => (
                    <li 
                      key={patient.id}
                      className="py-4 flex cursor-pointer hover:bg-gray-50"
                      onClick={() => setSelectedPatientId(patient.id)}
                    >
                      <div className="flex-shrink-0">
                        <span className="inline-block h-10 w-10 rounded-full overflow-hidden bg-gray-100">
                          <svg className="h-full w-full text-gray-300" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
                          </svg>
                        </span>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">{patient.firstName} {patient.lastName}</p>
                        <p className="text-sm text-gray-500">{patient.email}</p>
                      </div>
                    </li>
                  )) : (
                    <li className="py-4 text-center text-sm text-gray-500">
                      No patients found matching your search.
                    </li>
                  )}
                </ul>
              </div>
            </>
          ) : (
            <form onSubmit={handleSendMessage}>
              <div className="mb-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <span className="inline-block h-10 w-10 rounded-full overflow-hidden bg-gray-100">
                      <svg className="h-full w-full text-gray-300" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                    </span>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-900">{selectedPatient.firstName} {selectedPatient.lastName}</p>
                    <p className="text-sm text-gray-500">{selectedPatient.email}</p>
                  </div>
                  <button
                    type="button"
                    className="ml-auto text-xs text-indigo-600 hover:text-indigo-900"
                    onClick={() => setSelectedPatientId(null)}
                  >
                    Change
                  </button>
                </div>
              </div>
              
              <div className="mt-6">
                <label htmlFor="message" className="block text-sm font-medium text-gray-700">
                  Message
                </label>
                <div className="mt-1">
                  <textarea
                    id="message"
                    rows={5}
                    className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Type your message here..."
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    required
                  ></textarea>
                </div>
              </div>
              
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 mr-3"
                  onClick={() => {
                    setSelectedPatientId(null);
                    setMessageText('');
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  disabled={!messageText.trim()}
                >
                  <svg className="h-4 w-4 mr-1.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  Send Message
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
} 