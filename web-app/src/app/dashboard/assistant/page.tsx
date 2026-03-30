'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Card, Badge, Alert, Skeleton } from '@/components/ui';
import Link from 'next/link';

// Message interface
interface Message {
  id: string;
  content: string;
  sender: 'user' | 'assistant';
  timestamp: Date;
  category?: 'schedule' | 'documentation' | 'task' | 'general';
  relatedItems?: Array<{
    id: string;
    type: 'appointment' | 'patient' | 'document' | 'task';
    title: string;
    link?: string;
  }>;
}

// Add these new interfaces after the existing Message interface
interface DocumentTemplate {
  id: string;
  name: string;
  type: 'referral' | 'sickNote' | 'prescription';
  template: string;
}

interface GeneratedDocument {
  id: string;
  title: string;
  content: string;
  type: 'referral' | 'sickNote' | 'prescription';
  createdAt: Date;
  patientName?: string;
}

// Example suggested queries
const SUGGESTED_QUERIES = [
  "What appointments do I have today?",
  "Help me draft a referral letter for patient Smith",
  "What lab results are pending review?",
  "Create a sick note template",
  "Summarize my tasks for this week",
  "Set up availability for next month"
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: `Hello Dr. Smith, I'm your administrative assistant. I can help with scheduling, documentation, tasks, and more. How can I assist you today?`,
      sender: 'assistant',
      timestamp: new Date(),
      category: 'general'
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Add these new state variables after the existing ones
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [documentType, setDocumentType] = useState<'referral' | 'sickNote' | 'prescription'>('referral');
  const [documentContent, setDocumentContent] = useState('');
  const [documentTitle, setDocumentTitle] = useState('');
  const [generatedDocuments, setGeneratedDocuments] = useState<GeneratedDocument[]>([]);
  const [patientName, setPatientName] = useState('');
  
  // Document templates
  const documentTemplates: DocumentTemplate[] = [
    {
      id: '1',
      name: 'Standard Referral Letter',
      type: 'referral',
      template: `[DATE]

Dear Specialist,

RE: [PATIENT_NAME] - Referral for Specialist Assessment

I am writing to refer my patient, [PATIENT_NAME], for assessment and management of [CONDITION].

Patient Details:
- Name: [PATIENT_NAME]
- Date of Birth: [DOB]
- Contact Number: [PHONE]

Clinical Information:
- Presenting Symptoms: [SYMPTOMS]
- Duration: [DURATION]
- Relevant Medical History: [HISTORY]
- Current Medications: [MEDICATIONS]
- Investigations to Date: [INVESTIGATIONS]

I would appreciate your expert opinion regarding diagnosis and management options for this patient.

Thank you for seeing this patient. I look forward to your assessment and recommendations.

Yours sincerely,

Dr. Smith
General Practitioner
Medical Center
Contact: 555-123-4567
Email: dr.smith@medicalcenter.com`
    },
    {
      id: '2',
      name: 'Standard Sick Note',
      type: 'sickNote',
      template: `[DATE]

MEDICAL CERTIFICATE

This is to certify that [PATIENT_NAME] has been under my care and was examined on [EXAM_DATE].

In my professional opinion, they are:
☐ Fit to return to work/school on [RETURN_DATE]
☒ Unfit for work/school for a period of [DAYS] days from [START_DATE] to [END_DATE]
☐ Fit for modified duties as described: [MODIFICATIONS]

Diagnosis/Reason: [DIAGNOSIS]

Additional Notes:
[NOTES]

This certificate was issued on [DATE] at [LOCATION].

Signature: _____________________
Dr. Smith
General Practitioner
Medical Registration #: 12345
Contact: 555-123-4567`
    }
  ];

  // Animation effect on load
  useEffect(() => {
    setIsVisible(true);
  }, []);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Focus input on load
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  // Handle sending a new message
  const handleSendMessage = async (e?: React.FormEvent, suggestedQuery?: string) => {
    if (e) e.preventDefault();
    
    const messageText = suggestedQuery || input;
    if (!messageText.trim()) return;
    
    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      content: messageText,
      sender: 'user',
      timestamp: new Date(),
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);
    
    try {
      // This would connect to your actual AI service
      // For now, we'll simulate a response
      setTimeout(() => {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: getSimulatedResponse(messageText),
          sender: 'assistant',
          timestamp: new Date(),
          category: detectCategory(messageText),
          relatedItems: generateRelatedItems(messageText)
        };
        
        setMessages((prev) => [...prev, assistantMessage]);
        setIsTyping(false);
      }, 1500);
    } catch (error) {
      console.error('Error getting AI response:', error);
      setIsTyping(false);
      
      // Add error message
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          content: 'Sorry, I encountered an issue. Please try again.',
          sender: 'assistant',
          timestamp: new Date(),
          category: 'general'
        },
      ]);
    }
  };

  // Detect category of message
  const detectCategory = (query: string): 'schedule' | 'documentation' | 'task' | 'general' => {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('appointment') || lowerQuery.includes('schedule') || lowerQuery.includes('availability')) {
      return 'schedule';
    } else if (lowerQuery.includes('document') || lowerQuery.includes('note') || lowerQuery.includes('letter') || lowerQuery.includes('draft')) {
      return 'documentation';
    } else if (lowerQuery.includes('task') || lowerQuery.includes('to do') || lowerQuery.includes('review') || lowerQuery.includes('pending')) {
      return 'task';
    } else {
      return 'general';
    }
  };

  // Generate mock related items based on message content
  const generateRelatedItems = (query: string) => {
    const category = detectCategory(query);
    
    if (category === 'schedule') {
      return [
        { id: '1', type: 'appointment' as const, title: 'Sarah Johnson - Follow-up - 2:30 PM', link: '/dashboard/appointments' },
        { id: '2', type: 'appointment' as const, title: 'Michael Brown - Initial consultation - 3:45 PM', link: '/dashboard/appointments' },
      ];
    } else if (category === 'documentation') {
      return [
        { id: '1', type: 'document' as const, title: 'Referral letter template', link: '#' },
        { id: '2', type: 'patient' as const, title: 'View patient records', link: '/dashboard/patients' },
      ];
    } else if (category === 'task') {
      return [
        { id: '1', type: 'task' as const, title: 'Review lab results for patient #12345', link: '#' },
        { id: '2', type: 'task' as const, title: 'Sign prescription renewal', link: '#' },
      ];
    }
    
    return [];
  };

  // Temporary function to simulate AI responses
  const getSimulatedResponse = (query: string): string => {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('appointment') || lowerQuery.includes('schedule')) {
      return "You have 5 appointments today:\n\n1. Sarah Johnson at 2:30 PM (Follow-up)\n2. Michael Brown at 3:45 PM (Initial consultation)\n3. David Wilson at 4:15 PM (Prescription review)\n4. Emma Davis at 5:00 PM (Lab results discussion)\n5. Oliver Thompson at 5:30 PM (Annual physical)\n\nWould you like me to prepare any notes or information for these appointments?";
    } else if (lowerQuery.includes('draft') || lowerQuery.includes('letter') || lowerQuery.includes('referral')) {
      return "I can help draft a referral letter. Here's a template:\n\n[Date]\n\nDear Dr. [Recipient],\n\nRE: [Patient Name], DOB: [Date of Birth]\n\nI am writing to refer the above-named patient for [specialty] assessment. The patient has been experiencing [symptoms] for [duration].\n\nRelevant medical history includes: [list key medical history]\n\nCurrent medications: [list medications]\n\nRecent investigations: [list relevant test results]\n\nI would appreciate your opinion regarding [specific question or concern].\n\nThank you for seeing this patient. Please do not hesitate to contact me if you require any further information.\n\nYours sincerely,\n\nDr. Smith\n\nWould you like me to customize this template with specific patient information?";
    } else if (lowerQuery.includes('lab') || lowerQuery.includes('results') || lowerQuery.includes('pending')) {
      return "You have 3 sets of lab results pending review:\n\n1. Patient #12345 (John Smith): Complete Blood Count, Metabolic Panel\n2. Patient #67890 (Maria Garcia): Thyroid Function Tests\n3. Patient #54321 (Robert Johnson): Lipid Panel, HbA1c\n\nWould you like me to prepare summaries of these results or help you prioritize them?";
    } else if (lowerQuery.includes('task') || lowerQuery.includes('to do')) {
      return "Here are your current tasks:\n\n**High Priority:**\n- Review lab results for patient #12345 (due today)\n- Sign prescription renewal for patient #67890 (due tomorrow)\n- Complete chart review for today's visits (5 remaining)\n\n**Medium Priority:**\n- Prepare for tomorrow's team meeting\n- Respond to consultation request from Dr. Williams\n\n**Low Priority:**\n- Update clinical guidelines document\n- Review new research papers\n\nWould you like me to remind you about specific tasks or help you organize them?";
    } else if (lowerQuery.includes('sick note') || lowerQuery.includes('template')) {
      return "Here's a sick note template:\n\n[Clinic Letterhead]\n\nDate: [Current Date]\n\nTo Whom It May Concern:\n\nThis is to certify that [Patient Name] has been under my professional care and was examined by me on [Date of Examination].\n\nDue to medical reasons, it is my recommendation that the patient refrains from work/school for a period of [Duration] from [Start Date] to [End Date].\n\nThe patient may return to regular duties on [Return Date].\n\n[Optional: Limitations or modifications upon return]\n\nIf you require any additional information, please feel free to contact our office.\n\nSincerely,\n\nDr. Smith\n[Contact Information]\n\nWould you like me to fill in any specific details?";
    } else if (lowerQuery.includes('summarize') || lowerQuery.includes('this week')) {
      return "**Weekly Summary**\n\n**Appointments:** 27 patient consultations completed this week\n\n**Documentation:** 22 clinical notes completed, 5 referral letters sent\n\n**Tasks:** 18 completed, 7 pending\n\n**Upcoming deadlines:**\n- Complete CME requirements by Friday\n- Submit monthly clinical audit by end of week\n- Update patient education materials\n\nYou've completed 35% more tasks than the previous week. Great progress!";
    } else if (lowerQuery.includes('availability') || lowerQuery.includes('next month')) {
      return "I can help you set up your availability for next month.\n\nYour current regular hours are:\n- Monday: 9:00 AM - 5:00 PM\n- Tuesday: 9:00 AM - 5:00 PM\n- Wednesday: 9:00 AM - 5:00 PM\n- Thursday: 9:00 AM - 5:00 PM\n- Friday: 9:00 AM - 4:00 PM\n\nWould you like to:\n1. Keep the same hours for next month\n2. Modify your regular hours\n3. Block off specific dates for time off\n4. Set up special hours for specific dates";
    } else {
      return "I can help with scheduling, documentation, and administrative tasks. Here are some things I can assist with:\n\n- Appointment scheduling and management\n- Drafting clinical notes, referral letters, and other documents\n- Managing your tasks and priorities\n- Retrieving patient information\n- Organizing your calendar\n\nPlease let me know what you need help with today.";
    }
  };
  
  // Clear chat history
  const clearChat = () => {
    setMessages([
      {
        id: '1',
        content: `Hello Dr. Smith, I'm your administrative assistant. I can help with scheduling, documentation, and other tasks. How can I assist you today?`,
        sender: 'assistant',
        timestamp: new Date(),
        category: 'general'
      },
    ]);
  };
  
  // Filter messages by category
  const filteredMessages = selectedCategory 
    ? messages.filter(m => !m.category || m.category === selectedCategory || m.sender === 'user')
    : messages;

  // Get message category badge color
  const getCategoryColor = (category?: 'schedule' | 'documentation' | 'task' | 'general') => {
    switch (category) {
      case 'schedule': return 'primary';
      case 'documentation': return 'secondary';
      case 'task': return 'warning';
      case 'general':
      default: return 'default';
    }
  };

  // Get category name for display
  const getCategoryName = (category?: 'schedule' | 'documentation' | 'task' | 'general') => {
    switch (category) {
      case 'schedule': return 'Scheduling';
      case 'documentation': return 'Documentation';
      case 'task': return 'Tasks';
      case 'general': return 'General';
      default: return '';
    }
  };

  // Add this function to handle document generation
  const generateDocument = (type: 'referral' | 'sickNote' | 'prescription') => {
    // Get the template based on the selected type
    const template = documentTemplates.find(t => t.type === type);
    
    if (!template) return;
    
    // Get the current date in format DD/MM/YYYY
    const currentDate = new Date().toLocaleDateString('en-GB');
    
    // Replace placeholders with actual values
    let content = template.template
      .replace(/\[DATE\]/g, currentDate)
      .replace(/\[PATIENT_NAME\]/g, patientName || '[PATIENT_NAME]')
      .replace(/\[DOB\]/g, '[DOB]')
      .replace(/\[PHONE\]/g, '[PHONE]')
      .replace(/\[SYMPTOMS\]/g, '[SYMPTOMS]')
      .replace(/\[DURATION\]/g, '[DURATION]')
      .replace(/\[HISTORY\]/g, '[HISTORY]')
      .replace(/\[MEDICATIONS\]/g, '[MEDICATIONS]')
      .replace(/\[INVESTIGATIONS\]/g, '[INVESTIGATIONS]')
      .replace(/\[EXAM_DATE\]/g, currentDate)
      .replace(/\[RETURN_DATE\]/g, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-GB'))
      .replace(/\[DAYS\]/g, '7')
      .replace(/\[START_DATE\]/g, currentDate)
      .replace(/\[END_DATE\]/g, new Date(Date.now() + 7 * 24 *
60 * 60 * 1000).toLocaleDateString('en-GB'))
      .replace(/\[MODIFICATIONS\]/g, '[MODIFICATIONS]')
      .replace(/\[DIAGNOSIS\]/g, '[DIAGNOSIS]')
      .replace(/\[NOTES\]/g, '[NOTES]')
      .replace(/\[LOCATION\]/g, 'Medical Center');
    
    // Set the document content and title
    setDocumentContent(content);
    setDocumentTitle(type === 'referral' ? 'Referral Letter' : type === 'sickNote' ? 'Medical Certificate' : 'Prescription');
    setDocumentType(type);
    
    // Show the document modal
    setShowDocumentModal(true);
  };
  
  // Add this function to save the generated document
  const saveDocument = () => {
    // Create a new document object
    const newDocument: GeneratedDocument = {
      id: Date.now().toString(),
      title: documentTitle,
      content: documentContent,
      type: documentType,
      createdAt: new Date(),
      patientName: patientName
    };
    
    // Add the document to the list of generated documents
    setGeneratedDocuments([...generatedDocuments, newDocument]);
    
    // Close the modal
    setShowDocumentModal(false);
    
    // Add a message to the chat about the document generation
    const newMessage: Message = {
      id: Date.now().toString(),
      content: `I've created a ${documentType === 'referral' ? 'referral letter' : documentType === 'sickNote' ? 'sick note' : 'prescription'} for ${patientName || 'the patient'}.`,
      sender: 'assistant',
      timestamp: new Date(),
      category: 'documentation',
      relatedItems: [
        {
          id: newDocument.id,
          type: 'document',
          title: newDocument.title
        }
      ]
    };
    
    setMessages([...messages, newMessage]);
  };

  return (
    <div className={`flex flex-col h-[calc(100vh-6rem)] transition-opacity duration-500 ${
      isVisible ? 'opacity-100' : 'opacity-0'
    }`}>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[#0c4a6e] relative pb-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-1/3 after:h-1 after:bg-gradient-to-r after:from-[#0ea5e9] after:to-[#38bdf8]">
          Medical Assistant
        </h1>
        <div className="flex space-x-2">
          <button
            onClick={clearChat}
            className="inline-flex items-center px-3 py-2 border border-[#e0f2fe] text-sm leading-4 font-medium rounded-md text-[#0284c7] bg-white hover:bg-[#f0f9ff] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0ea5e9] transition-colors duration-200"
          >
            <svg className="mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear Chat
          </button>
        </div>
      </div>

      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* Main chat area */}
        <div className="flex flex-col flex-1 overflow-hidden bg-white border border-[#e0f2fe] rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300">
          {/* Category filter tabs */}
          <div className="pt-4 px-4 bg-[#f0f9ff] border-b border-[#e0f2fe]">
            <div className="flex space-x-2 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`px-3 py-1 text-sm font-medium rounded-full transition-colors duration-200 ${
                  selectedCategory === null 
                    ? 'bg-[#bae6fd] text-[#0c4a6e]' 
                    : 'bg-[#f8fafc] text-[#64748b] hover:bg-[#e0f2fe]'
                }`}
              >
                All
              </button>
              {['schedule', 'documentation', 'task', 'general'].map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category as any)}
                  className={`px-3 py-1 text-sm font-medium rounded-full transition-colors duration-200 ${
                    selectedCategory === category 
                      ? 'bg-[#bae6fd] text-[#0c4a6e]' 
                      : 'bg-[#f8fafc] text-[#64748b] hover:bg-[#e0f2fe]'
                  }`}
                >
                  {getCategoryName(category as any)}
                </button>
              ))}
            </div>
          </div>
          
          {/* Messages list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {filteredMessages.map((message) => (
              <div 
                key={message.id} 
                className={`flex ${message.sender === 'assistant' ? 'justify-start' : 'justify-end'}`}
              >
                <div 
                  className={`max-w-3/4 rounded-lg px-4 py-2 shadow-sm hover:shadow transition-shadow duration-200 ${
                    message.sender === 'assistant' 
                      ? 'bg-gradient-to-r from-[#f0f9ff] to-[#e0f2fe] text-[#0c4a6e]' 
                      : 'bg-white border border-[#e0f2fe] text-[#334155]'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{message.content}</div>
                  
                  {message.sender === 'assistant' && message.relatedItems && message.relatedItems.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-[#e0f2fe]">
                      <p className="text-xs font-medium text-[#64748b] mb-2">Related:</p>
                      <div className="flex flex-wrap gap-2">
                        {message.relatedItems.map((item) => (
                          <Link 
                            key={item.id} 
                            href={item.link || '#'} 
                            className="inline-block px-2 py-1 bg-[#f0f9ff] hover:bg-[#bae6fd] rounded text-xs text-[#0284c7] transition-colors duration-200"
                          >
                            {item.title}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {message.category && (
                    <div className="flex justify-end mt-1">
                      <Badge 
                        variant={getCategoryColor(message.category) as any} 
                        label={getCategoryName(message.category)}
                        className="transform transition-transform duration-200 hover:scale-105"
                        glow
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#e0f2fe] text-[#334155] rounded-lg px-4 py-2 animate-pulse">
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 rounded-full bg-[#38bdf8] animate-bounce"></div>
                    <div className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 rounded-full bg-[#0284c7] animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
          
          {/* Input area */}
          <div className="p-4 border-t border-[#e0f2fe] bg-white">
            <form onSubmit={handleSendMessage} className="flex">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 border border-[#e0f2fe] rounded-l-md py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] focus:border-[#0ea5e9] transition-colors duration-200"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] text-white rounded-r-md px-4 py-2 text-sm font-medium hover:from-[#0284c7] hover:to-[#075985] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0ea5e9] disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
              >
                Send
              </button>
            </form>
          </div>
        </div>
        
        {/* Sidebar */}
        <div className="hidden lg:block w-72 space-y-6 overflow-y-auto transform transition-all duration-500">
          {/* Capabilities section */}
          <Card variant="bordered" className="transform transition-all duration-300 hover:shadow-md hover:scale-[1.02]">
            <div className="p-4">
              <h3 className="text-sm font-medium text-[#0c4a6e] mb-2">Capabilities</h3>
              <ul className="space-y-1 text-sm text-[#64748b]">
                <li className="flex items-center">
                  <svg className="w-4 h-4 mr-2 text-[#0ea5e9]" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Scheduling assistance
                </li>
                <li className="flex items-center">
                  <svg className="w-4 h-4 mr-2 text-[#0ea5e9]" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Document creation
                </li>
                <li className="flex items-center">
                  <svg className="w-4 h-4 mr-2 text-[#0ea5e9]" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Task management
                </li>
                <li className="flex items-center">
                  <svg className="w-4 h-4 mr-2 text-[#0ea5e9]" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Information retrieval
                </li>
                <li className="flex items-center">
                  <svg className="w-4 h-4 mr-2 text-[#0ea5e9]" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Clinical workflow support
                </li>
              </ul>
            </div>
          </Card>
          
          {/* Suggested queries */}
          <Card variant="bordered" className="transform transition-all duration-300 hover:shadow-md hover:scale-[1.02]">
            <div className="p-4">
              <h3 className="text-sm font-medium text-[#0c4a6e] mb-2">Try asking</h3>
              <div className="space-y-2">
                {SUGGESTED_QUERIES.map((query) => (
                  <button 
                    key={query}
                    onClick={() => handleSendMessage(undefined, query)}
                    className="w-full text-left p-2 text-sm bg-[#f0f9ff] hover:bg-[#e0f2fe] rounded-md text-[#334155] transition-colors duration-200"
                  >
                    {query}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Document Generation Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <button
          onClick={() => generateDocument('referral')}
          className="flex items-center justify-center p-4 bg-white rounded-lg shadow-md hover:shadow-lg transition-all border border-[#e2e8f0] hover:border-[#0ea5e9]"
        >
          <div className="flex flex-col items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-[#0ea5e9] mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-sm font-medium text-gray-700">Generate Referral Letter</span>
          </div>
        </button>
        
        <button
          onClick={() => generateDocument('sickNote')}
          className="flex items-center justify-center p-4 bg-white rounded-lg shadow-md hover:shadow-lg transition-all border border-[#e2e8f0] hover:border-[#0ea5e9]"
        >
          <div className="flex flex-col items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-[#0ea5e9] mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <span className="text-sm font-medium text-gray-700">Generate Sick Note</span>
          </div>
        </button>
        
        <button
          onClick={() => generateDocument('prescription')}
          className="flex items-center justify-center p-4 bg-white rounded-lg shadow-md hover:shadow-lg transition-all border border-[#e2e8f0] hover:border-[#0ea5e9]"
        >
          <div className="flex flex-col items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-[#0ea5e9] mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
            <span className="text-sm font-medium text-gray-700">Generate Prescription</span>
          </div>
        </button>
      </div>

      {/* Recent Documents Section */}
      {generatedDocuments.length > 0 && (
        <div className="mb-6 bg-white rounded-lg shadow-md p-4">
          <h2 className="text-lg font-semibold text-[#0c4a6e] mb-3">Recent Documents</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {generatedDocuments.map(doc => (
              <div 
                key={doc.id}
                className="p-3 border border-gray-200 rounded-md hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => {
                  setDocumentContent(doc.content);
                  setDocumentTitle(doc.title);
                  setDocumentType(doc.type);
                  setShowDocumentModal(true);
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{doc.title}</span>
                  <Badge variant={doc.type === 'referral' ? 'primary' : doc.type === 'sickNote' ? 'secondary' : 'default'}>
                    {doc.type === 'referral' ? 'Referral' : doc.type === 'sickNote' ? 'Sick Note' : 'Prescription'}
                  </Badge>
                </div>
                <div className="text-xs text-gray-500">
                  {doc.createdAt.toLocaleDateString()} • {doc.patientName || 'No patient name'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add the document modal */}
      {showDocumentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-4xl max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-[#0c4a6e]">{documentTitle}</h2>
              <button onClick={() => setShowDocumentModal(false)} className="text-gray-500 hover:text-gray-700">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-4 flex-1 overflow-auto">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient Name</label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Enter patient name"
                  className="w-full p-2 border border-gray-300 rounded-md"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Document Content</label>
                <textarea
                  value={documentContent}
                  onChange={(e) => setDocumentContent(e.target.value)}
                  className="w-full h-96 p-4 border border-gray-300 rounded-md font-mono text-sm"
                />
              </div>
            </div>
            
            <div className="p-4 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setShowDocumentModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={saveDocument}
                className="px-4 py-2 text-white bg-[#0ea5e9] rounded-md hover:bg-[#0c4a6e]"
              >
                Save Document
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 