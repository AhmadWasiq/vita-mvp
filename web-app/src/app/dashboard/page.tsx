'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import api from '@/lib/api';
import { Card, Badge, Alert, Skeleton } from '@/components/ui';
import { Patient } from '@/types/models';
import Button from '@/components/ui/Button';

// Define types for our dashboard stats
interface DashboardStat {
  name: string;
  stat: string;
  change: string;
  changeType: 'increase' | 'decrease' | 'neutral';
}

// Extended Patient interface for dashboard display
interface PatientWithStatus extends Patient {
  lastSymptom?: string;
  lastActivity?: string;
  urgencyLevel?: 'low' | 'medium' | 'high' | 'emergency';
  needsReview?: boolean;
  aiConsultation?: {
    date: string;
    summary: string;
    status: 'pending' | 'reviewed' | 'approved';
  };
}

// Replace mock data with useFetch hooks
export default function Dashboard() {
  const { data: dashboardStats, error: statsError, isLoading: statsLoading } = useFetch(() => api.doctor.getDashboardStats());
  const { data: patients, error: patientsError, isLoading: patientsLoading } = useFetch(() => api.patients.getAll());
  const { data: recentSymptoms, error: symptomsError, isLoading: symptomsLoading } = useFetch(() => api.patients.getRecentSymptomData());
  
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedPatientId, setExpandedPatientId] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [hasRealData, setHasRealData] = useState(false);
  
  // Animation effect on load
  useEffect(() => {
    setIsVisible(true);
  }, []);
  
  // Check if we have real symptom data
  useEffect(() => {
    // Check if we have any patients data first 
    const hasRealPatients = patients?.data?.patients && patients.data.patients.length > 0;
    
    // Check if we have any symptom data
    const hasRealSymptoms = recentSymptoms?.data?.symptoms && recentSymptoms.data.symptoms.length > 0;
    
    // Set real data flag if we have either real patients or symptoms
    setHasRealData(hasRealPatients || hasRealSymptoms);
  }, [recentSymptoms, patients]);
  
  // Combined loading state
  const isLoading = statsLoading || patientsLoading || symptomsLoading;
  
  // Format the dashboard stats into the expected structure
  const formattedStats: DashboardStat[] = useMemo(() => {
    if (!dashboardStats || !dashboardStats.data || !dashboardStats.data.stats) {
      return [
        { name: 'Total Patients', stat: '0', change: '0%', changeType: 'neutral' },
        { name: 'Today\'s Appointments', stat: '0', change: '0%', changeType: 'neutral' },
        { name: 'Pending Messages', stat: '0', change: '0%', changeType: 'neutral' },
        { name: 'Patients Needing Review', stat: '0', change: '0%', changeType: 'neutral' }
      ];
    }
    
    return dashboardStats.data.stats.map((stat: any) => ({
      name: stat.name || 'Unknown',
      stat: (stat.value !== undefined && stat.value !== null) ? String(stat.value) : '0',
      change: stat.change || '0%',
      changeType: stat.changeType || 'neutral'
    }));
  }, [dashboardStats]);
  
  // Filter patients based on search term
  const filteredPatients = useMemo(() => {
    if (!patients || !patients.data || !patients.data.patients) {
      console.log('No patients data available:', patients);
      return [];
    }
    
    const patientList = patients.data.patients;
    if (!searchTerm) return patientList;
    
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    return patientList.filter((patient: PatientWithStatus) => {
      return (
        (patient.firstName || '').toLowerCase().includes(lowerCaseSearchTerm) ||
        (patient.lastName || '').toLowerCase().includes(lowerCaseSearchTerm) ||
        (patient.email || '').toLowerCase().includes(lowerCaseSearchTerm) ||
        (patient.lastSymptom || '').toLowerCase().includes(lowerCaseSearchTerm)
      );
    });
  }, [patients, searchTerm]);

  // Get recent patients with symptoms
  const recentPatientsWithSymptoms = useMemo(() => {
    if (!recentSymptoms?.data?.symptoms) {
      console.log('No symptom data available:', recentSymptoms);
      return [];
    }
    
    console.log('Got symptom data:', JSON.stringify(recentSymptoms.data.symptoms, null, 2));
    
    return recentSymptoms.data.symptoms.map((symptom: any) => {
      console.log('Processing symptom:', symptom);
      return {
        id: symptom.patientId || `patient-${Date.now()}`,
        firstName: symptom.patientName ? symptom.patientName.split(' ')[0] : 'New',
        lastName: symptom.patientName ? symptom.patientName.split(' ')[1] || 'Patient' : 'Patient',
        lastSymptom: symptom.symptomSummary || 'Unknown symptom',
        urgencyLevel: symptom.severity === 'high' ? 'high' : 
                     symptom.severity === 'moderate' ? 'medium' : 'low',
        lastActivity: symptom.timestamp ? new Date(symptom.timestamp).toLocaleString() : 'Recently',
        needsReview: symptom.needsReview
      };
    });
  }, [recentSymptoms]);
  
  // Use symptom data over patient data when available
  const displayPatients = recentPatientsWithSymptoms.length > 0 ? 
    recentPatientsWithSymptoms : 
    (filteredPatients || []);

  // Handle error states
  if (statsError || patientsError || symptomsError) {
    console.error('Dashboard errors:', { statsError, patientsError, symptomsError });
    return (
      <div className="p-6">
        <Alert 
          type="error" 
          title="Error loading dashboard data" 
          message={(statsError?.message || patientsError?.message || symptomsError?.message || 'An unexpected error occurred. Please try refreshing the page.') + ' Make sure the API server is running.'}
        />
      </div>
    );
  }

  // Add this right after your loading/error checks, before the return
  let dataSourceNotice = null;
  if (!isLoading && !statsError && !patientsError && !symptomsError) {
    dataSourceNotice = (
      <div className={`mb-4 px-4 py-2 rounded-md ${hasRealData ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
        <p className="text-sm font-medium">
          {hasRealData 
            ? 'Displaying real patient data from the database' 
            : 'Displaying mock patient data - connect the mobile app to see real symptom data'}
        </p>
      </div>
    );
  }

  // Right before the return statement, add a check for real data vs empty state:
  const hasPatients = filteredPatients && filteredPatients.length > 0;
  const hasSymptoms = recentPatientsWithSymptoms && recentPatientsWithSymptoms.length > 0;

  return (
    <div className={`space-y-4 p-6 transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
        <h1 className="text-2xl font-bold text-[#0c4a6e] mb-4 md:mb-0">
          {isLoading ? (
            <Skeleton className="h-8 w-48" />
          ) : (
            <>Welcome, Doctor</>
          )}
        </h1>
        <div className="flex items-center space-x-2">
          <div className="text-sm text-[#94a3b8]">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </div>
        </div>
      </div>
      
      {dataSourceNotice}
      
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        {statsLoading ? (
          // Loading skeleton for stats
          Array(4).fill(0).map((_, index) => (
            <Card key={`stat-skeleton-${index}`} className="p-5">
              <Skeleton className="h-7 w-1/2 mb-2" />
              <Skeleton className="h-10 w-1/4" />
              <Skeleton className="h-6 w-1/3 mt-2" />
            </Card>
          ))
        ) : (
          // Actual stats
          formattedStats.map((item, index) => (
            <Card key={index} className="p-5">
              <p className="text-sm font-medium text-gray-500">{item.name}</p>
              <p className="mt-1 text-3xl font-semibold text-[#0c4a6e]">{item.stat}</p>
              <div className={`mt-2 flex items-center text-sm ${
                item.changeType === 'increase' 
                  ? 'text-green-600' 
                  : item.changeType === 'decrease' 
                    ? 'text-red-600' 
                    : 'text-gray-500'
              }`}>
                {item.changeType === 'increase' ? (
                  <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                  </svg>
                ) : item.changeType === 'decrease' ? (
                  <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                  </svg>
                ) : null}
                <span>{item.change}</span>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Add a clear notice about real vs mock data */}
      {!hasPatients && !hasSymptoms && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-6">
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">No Real Patient Data</h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>All mock data has been removed to test real connections. To see actual patient data:</p>
                  <ol className="list-decimal list-inside mt-2 ml-2">
                    <li>Create a patient account in the mobile app</li>
                    <li>Submit symptom information from the mobile app</li>
                    <li>Refresh this dashboard to see real patient data</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Patients Section */}
      <Card className="mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-[#0c4a6e] mb-3 sm:mb-0">
            Recent Patients
          </h2>
          <div className="w-full sm:w-64">
            <input
              type="text"
              placeholder="Search patients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] focus:border-transparent"
            />
          </div>
        </div>
        
        <div className="overflow-hidden">
          {isLoading ? (
            // Loading skeleton for patients
            <div className="p-5">
              {Array(5).fill(0).map((_, index) => (
                <div key={`patient-skeleton-${index}`} className="border-b border-gray-100 pb-4 mb-4 last:mb-0 last:pb-0">
                  <div className="flex items-center">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="ml-4 flex-1">
                      <Skeleton className="h-5 w-1/4 mb-2" />
                      <Skeleton className="h-4 w-1/3" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : displayPatients.length === 0 ? (
            // Empty state for no patients or no search results
            <div className="p-10 text-center">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                {searchTerm ? 'No patients match your search' : 'No patients found'}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm 
                  ? 'Try adjusting your search criteria' 
                  : 'Get started by adding your first patient'
                }
              </p>
            </div>
          ) : (
            // Patient list
            <ul className="divide-y divide-gray-100">
              {displayPatients.map((patient: PatientWithStatus) => (
                <li key={`${patient.id}-${Math.random().toString(36).substring(2, 9)}`} className="p-5">
                  {/* Patient row content */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center min-w-0">
                      <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold">
                        {patient.firstName?.[0]}{patient.lastName?.[0]}
                      </div>
                      <div className="ml-4">
                        <h3 className="text-sm font-medium text-gray-900 truncate">
                          {patient.firstName} {patient.lastName}
                        </h3>
                        <div className="mt-1 flex items-center">
                          <span className="text-sm text-gray-500 truncate">
                            {patient.lastSymptom || 'No symptoms reported'}
                          </span>
                          {patient.lastActivity && (
                            <span className="ml-2 text-xs text-gray-400">
                              • {patient.lastActivity}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center">
                      {patient.urgencyLevel && (
                        <Badge 
                          variant={
                            patient.urgencyLevel === 'emergency' ? 'danger' :
                            patient.urgencyLevel === 'high' ? 'warning' : 
                            patient.urgencyLevel === 'medium' ? 'secondary' : 
                            'success'
                          } 
                          label={
                            patient.urgencyLevel === 'emergency' ? 'Emergency' :
                            patient.urgencyLevel === 'high' ? 'High Priority' : 
                            patient.urgencyLevel === 'medium' ? 'Medium Priority' : 
                            'Low Priority'
                          }
                          size="sm"
                          className="mr-3"
                        />
                      )}
                      
                      <Link href={`/dashboard/patients/${patient.id}`}>
                        <Button variant="primary" size="sm">
                          Review
                        </Button>
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          
          <div className="border-t border-gray-100 p-4 flex justify-center">
            <Link href="/dashboard/patients" className="text-sm text-[#0ea5e9] hover:text-[#0c4a6e]">
              View all patients
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
} 