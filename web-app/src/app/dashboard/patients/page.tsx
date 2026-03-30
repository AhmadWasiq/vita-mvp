'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import api from '@/lib/api';
import { Card, Badge, Alert, Skeleton } from '@/components/ui';
import Button from '@/components/ui/Button';
import { Patient } from '@/types/models';

interface PatientWithStatus extends Patient {
  lastSymptom?: string;
  lastActivity?: string;
  urgencyLevel?: 'low' | 'medium' | 'high' | 'emergency';
}

export default function PatientsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedPatientId, setExpandedPatientId] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  
  // Animation effect on load
  useEffect(() => {
    setIsVisible(true);
  }, []);

  // Fetch patients data
  const { 
    data: patientsData, 
    isLoading: patientsLoading, 
    error: patientsError 
  } = useFetch(() => api.patients.getAll());

  // Fetch recent symptom data
  const {
    data: symptomData,
    isLoading: symptomLoading,
    error: symptomError
  } = useFetch(() => api.patients.getRecentSymptomData());

  // Handle patient expansion toggle
  const togglePatientExpand = (patientId: string) => {
    setExpandedPatientId(expandedPatientId === patientId ? null : patientId);
  };

  // Combine patient and symptom data
  const enhancedPatients = useMemo(() => {
    if (!patientsData?.data?.patients) return [];
    
    const patients = patientsData.data.patients;
    const symptoms = symptomData?.data?.symptoms || [];
    
    // Map symptoms by patient ID for quick lookup
    const symptomsByPatient: Record<string, any> = {};
    symptoms.forEach((symptom: any) => {
      symptomsByPatient[symptom.patientId] = symptom;
    });
    
    // Enhance patient objects with symptom data when available
    return patients.map((patient: PatientWithStatus) => {
      const patientSymptom = symptomsByPatient[patient.id];
      if (patientSymptom) {
        return {
          ...patient,
          lastSymptom: patientSymptom.symptomSummary,
          lastActivity: new Date(patientSymptom.timestamp).toLocaleString(),
          urgencyLevel: patientSymptom.severity === 'high' ? 'high' : 
                         patientSymptom.severity === 'moderate' ? 'medium' : 'low',
          needsReview: patientSymptom.needsReview
        };
      }
      return patient;
    });
  }, [patientsData, symptomData]);

  // Filter patients based on search term
  const filteredPatients = !enhancedPatients
    ? []
    : enhancedPatients.filter((patient: PatientWithStatus) => {
        const fullName = `${patient.firstName} ${patient.lastName}`.toLowerCase();
        return fullName.includes(searchTerm.toLowerCase());
      });

  // Get urgency badge variant
  const getUrgencyBadge = (level?: 'low' | 'medium' | 'high' | 'emergency') => {
    switch (level) {
      case 'emergency': return { variant: 'danger', label: 'Emergency' };
      case 'high': return { variant: 'warning', label: 'High Priority' };
      case 'medium': return { variant: 'secondary', label: 'Medium Priority' };
      case 'low': return { variant: 'success', label: 'Low Priority' };
      default: return { variant: 'default', label: 'No Priority' };
    }
  };

  // Combined loading state
  const isLoading = patientsLoading || symptomLoading;

  // Render loading state
  if (isLoading) {
    return (
      <div className="space-y-6 p-4">
        <div className="flex justify-between items-center mb-6">
          <Skeleton className="h-8 w-56" variant="pulse" />
          <Skeleton className="h-10 w-32" variant="pulse" />
        </div>
        
        <Card padding="none">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="border-b border-[#e0f2fe] p-4">
              <Skeleton className="h-6 w-1/3 mb-3" variant="pulse" />
              <Skeleton className="h-4 w-1/2 mb-2" variant="pulse" />
              <Skeleton className="h-4 w-3/4" variant="pulse" />
            </div>
          ))}
        </Card>
      </div>
    );
  }

  // Handle error state
  if (patientsError || symptomError) {
    return (
      <Alert
        type="error"
        title="Error"
        message={
          patientsError?.message || 
          symptomError?.message || 
          "Unable to load patient data. Please try again later."
        }
      />
    );
  }

  // Check if we have any real patients
  const hasRealPatients = filteredPatients && filteredPatients.length > 0;

  return (
    <div className={`transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
      <div className="bg-white shadow-sm">
        <div className="px-4 sm:px-6 lg:max-w-6xl lg:mx-auto lg:px-8">
          <div className="py-6 md:flex md:items-center md:justify-between">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold leading-7 text-gray-900 sm:truncate">
                Patients
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-6">
        {/* Search and filter */}
        <div className="flex justify-between items-center mb-6">
          <div className="max-w-lg w-full lg:max-w-xs">
            <label htmlFor="search" className="sr-only">Search</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
              </div>
              <input
                id="search"
                name="search"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="Search patients"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* No patients notice */}
        {!hasRealPatients && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">No Real Patient Data Available</h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>All mock patient data has been removed. To see real patient data:</p>
                  <ol className="list-decimal list-inside mt-2 ml-2">
                    <li>Create a patient account in the mobile app</li>
                    <li>Submit symptom information from the mobile app</li>
                    <li>Refresh this page to see real patient data</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Patients list */}
        <Card padding="none">
          {hasRealPatients ? (
            <ul className="divide-y divide-gray-200">
              {filteredPatients.map((patient: PatientWithStatus) => (
                <li key={patient.id} className="hover:bg-[#f0f9ff] transition-colors duration-200 group">
                  <div className="px-4 py-4 flex items-center sm:px-6">
                    <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between">
                      <div>
                        <div className="flex text-sm">
                          <p className="font-medium text-[#0c4a6e] truncate">{patient.firstName} {patient.lastName}</p>
                          <p className="ml-1 flex-shrink-0 font-normal text-[#64748b]">
                            {patient.email && `(${patient.email})`}
                          </p>
                        </div>
                        <div className="mt-2 flex">
                          <div className="flex items-center text-sm text-[#64748b]">
                            <p>
                              {patient.lastSymptom || 'No recent symptoms'}
                              {patient.lastActivity && ` • ${patient.lastActivity}`}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 flex-shrink-0 sm:mt-0 sm:ml-5">
                        <div className="flex -space-x-1 overflow-hidden">
                          {patient.urgencyLevel && (
                            <Badge
                              variant={
                                patient.urgencyLevel === 'emergency' ? 'danger' :
                                patient.urgencyLevel === 'high' ? 'warning' : 
                                patient.urgencyLevel === 'medium' ? 'secondary' : 
                                'success'
                              }
                              label={getUrgencyBadge(patient.urgencyLevel).label}
                              size="sm"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="ml-5 flex-shrink-0">
                      <div className="flex space-x-2">
                        <Button
                          onClick={() => togglePatientExpand(patient.id)}
                          variant="outline"
                          size="sm"
                        >
                          {expandedPatientId === patient.id ? 'Less Info' : 'More Info'}
                        </Button>
                        <Link href={`/dashboard/patients/${patient.id}`}>
                          <Button variant="primary" size="sm">
                            View Profile
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                  
                  {expandedPatientId === patient.id && (
                    <div className="mt-4 pt-3 border-t border-[#e0f2fe] animate-fadeIn">
                      <dl className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                        <div className="sm:col-span-1">
                          <dt className="text-xs font-medium text-[#64748b]">Email</dt>
                          <dd className="mt-1 text-sm text-[#0c4a6e]">{patient.email || '—'}</dd>
                        </div>
                        <div className="sm:col-span-1">
                          <dt className="text-xs font-medium text-[#64748b]">Phone</dt>
                          <dd className="mt-1 text-sm text-[#0c4a6e]">{patient.phone || '—'}</dd>
                        </div>
                        <div className="sm:col-span-1">
                          <dt className="text-xs font-medium text-[#64748b]">Date of Birth</dt>
                          <dd className="mt-1 text-sm text-[#0c4a6e]">{patient.dateOfBirth || '—'}</dd>
                        </div>
                        <div className="sm:col-span-1">
                          <dt className="text-xs font-medium text-[#64748b]">Medical History</dt>
                          <dd className="mt-1 text-sm text-[#0c4a6e]">
                            {patient.medicalHistory && Array.isArray(patient.medicalHistory) 
                              ? patient.medicalHistory.join(', ') 
                              : 'No history recorded'}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-6 text-center text-gray-500">
              <p>No patients found. Please use the mobile app to create patient accounts.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
} 