import React, { useState } from 'react';

interface SymptomData {
  name: string;
  duration: string;
  severity: string;
  description: string;
  frequency?: string;
  location?: string;
  triggers?: string[];
  relievingFactors?: string[];
}

interface Message {
  content: string;
  role: 'user' | 'assistant' | 'system';
  timestamp: string;
}

interface StructuredSymptomSummary {
  id: string;
  chatSessionId: string;
  chiefComplaint: string;
  severity: 'minor' | 'moderate' | 'urgent';
  symptoms: SymptomData[];
  medicalHistory: string[];
  medications: string[];
  vitalConcerns: string[];
  assessmentSummary: string;
  recommendedActions: string[];
  conversation?: Message[];
  doctorNotes?: string;
  createdAt: string;
  updatedAt: string;
}

interface StructuredSymptomViewProps {
  data: StructuredSymptomSummary;
  onAddNote?: (note: string) => void;
}

const StructuredSymptomView: React.FC<StructuredSymptomViewProps> = ({ data, onAddNote }) => {
  const [doctorNote, setDoctorNote] = React.useState(data.doctorNotes || '');
  const [showRawConversation, setShowRawConversation] = useState(false);
  
  // Get severity color
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'urgent':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'moderate':
        return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'minor':
        return 'text-green-600 bg-green-50 border-green-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };
  
  // Get severity badge
  const SeverityBadge = ({ severity }: { severity: string }) => (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getSeverityColor(severity)} border`}>
      {severity.charAt(0).toUpperCase() + severity.slice(1)}
    </span>
  );
  
  // Handle note submission
  const handleNoteSubmit = () => {
    if (onAddNote) {
      onAddNote(doctorNote);
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };
  
  return (
    <div className="bg-white shadow overflow-hidden sm:rounded-lg">
      <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
        <div>
          <h3 className="text-lg leading-6 font-medium text-gray-900">Patient Symptom Summary</h3>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Structured data from AI conversation
          </p>
          <p className="text-xs text-gray-400">
            Collected: {formatDate(data.createdAt)}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <SeverityBadge severity={data.severity} />
          {data.vitalConcerns.length > 0 && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-red-600 bg-red-50 border border-red-200">
              <svg className="h-4 w-4 mr-1 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Vital Concerns
            </span>
          )}
          {data.conversation && (
            <button 
              onClick={() => setShowRawConversation(!showRawConversation)}
              className="ml-2 inline-flex items-center px-3 py-1 border border-transparent text-xs leading-4 font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              {showRawConversation ? 'Hide Raw Conversation' : 'Show Raw Conversation'}
            </button>
          )}
        </div>
      </div>
      
      <div className="border-t border-gray-200 px-4 py-5 sm:p-0">
        <dl className="sm:divide-y sm:divide-gray-200">
          {/* Chief Complaint */}
          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">Chief Complaint</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2 font-semibold">{data.chiefComplaint}</dd>
          </div>
          
          {/* Symptoms */}
          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">Symptoms</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
              <ul className="border border-gray-200 rounded-md divide-y divide-gray-200">
                {data.symptoms.map((symptom, index) => (
                  <li key={index} className="pl-3 pr-4 py-3 flex items-start justify-between text-sm">
                    <div className="w-full">
                      <div className="flex justify-between">
                        <p className="font-medium">{symptom.name}</p>
                        <div className="ml-2 flex-shrink-0">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            parseInt(symptom.severity) > 7 ? 'bg-red-100 text-red-800' :
                            parseInt(symptom.severity) > 4 ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            Severity: {symptom.severity}/10
                          </span>
                        </div>
                      </div>
                      <p className="text-gray-500">Duration: {symptom.duration}</p>
                      {symptom.frequency && <p className="text-gray-500">Frequency: {symptom.frequency}</p>}
                      {symptom.location && <p className="text-gray-500">Location: {symptom.location}</p>}
                      <p className="text-gray-700 mt-1">{symptom.description}</p>
                      
                      {/* Display triggers if available */}
                      {symptom.triggers && symptom.triggers.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-500">Triggers:</p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {symptom.triggers.map((trigger, tidx) => (
                              <span key={tidx} className="px-2 py-1 text-xs rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                {trigger}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Display relieving factors if available */}
                      {symptom.relievingFactors && symptom.relievingFactors.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-500">Relieving Factors:</p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {symptom.relievingFactors.map((factor, fidx) => (
                              <span key={fidx} className="px-2 py-1 text-xs rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                                {factor}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          
          {/* Medical History */}
          {data.medicalHistory.length > 0 && (
            <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Medical History</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                <ul className="divide-y divide-gray-200 border border-gray-200 rounded-md">
                  {data.medicalHistory.map((item, index) => (
                    <li key={index} className="px-4 py-2 flex items-center">
                      <svg className="h-5 w-5 mr-2 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          
          {/* Medications */}
          {data.medications.length > 0 && (
            <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Medications</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                <ul className="divide-y divide-gray-200 border border-gray-200 rounded-md">
                  {data.medications.map((med, index) => (
                    <li key={index} className="px-4 py-2 flex items-center">
                      <svg className="h-5 w-5 mr-2 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                      </svg>
                      {med}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          
          {/* Vital Concerns */}
          {data.vitalConcerns.length > 0 && (
            <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 bg-red-50">
              <dt className="text-sm font-medium text-red-500">Vital Concerns</dt>
              <dd className="mt-1 text-sm text-red-700 sm:mt-0 sm:col-span-2">
                <ul className="divide-y divide-red-200 border border-red-200 rounded-md bg-white">
                  {data.vitalConcerns.map((concern, index) => (
                    <li key={index} className="px-4 py-2 flex items-center">
                      <svg className="h-5 w-5 mr-2 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      {concern}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          
          {/* Assessment Summary */}
          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">Assessment Summary</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2 bg-blue-50 p-3 rounded-md">
              {data.assessmentSummary}
            </dd>
          </div>
          
          {/* Recommended Actions */}
          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">Recommended Actions</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
              <ul className="divide-y divide-gray-200 border border-gray-200 rounded-md">
                {data.recommendedActions.map((action, index) => (
                  <li key={index} className="px-4 py-2 flex items-center">
                    <svg className="h-5 w-5 mr-2 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {action}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          
          {/* Raw Conversation View */}
          {showRawConversation && data.conversation && (
            <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Raw Conversation</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                <div className="border border-gray-200 rounded-md overflow-hidden bg-gray-50 max-h-96 overflow-y-auto">
                  {data.conversation.map((message, index) => (
                    <div key={index} className={`p-3 ${message.role === 'user' ? 'bg-blue-50' : message.role === 'assistant' ? 'bg-green-50' : 'bg-gray-100'} border-b border-gray-200`}>
                      <div className="flex justify-between mb-1">
                        <span className="font-semibold text-xs">
                          {message.role === 'user' ? 'Patient' : message.role === 'assistant' ? 'AI Assistant' : 'System'}
                        </span>
                        <span className="text-xs text-gray-500">{new Date(message.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </div>
                  ))}
                </div>
              </dd>
            </div>
          )}
          
          {/* Doctor Notes */}
          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">Doctor Notes</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
              <textarea
                rows={4}
                className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border border-gray-300 rounded-md p-2"
                placeholder="Add your notes here..."
                value={doctorNote}
                onChange={(e) => setDoctorNote(e.target.value)}
              />
              {onAddNote && (
                <button
                  type="button"
                  onClick={handleNoteSubmit}
                  className="mt-2 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Save Notes
                </button>
              )}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

export default StructuredSymptomView; 