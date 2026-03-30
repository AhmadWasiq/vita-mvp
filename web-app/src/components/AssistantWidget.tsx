'use client';

import React, { useState, useRef, useEffect } from 'react';
import Button from './ui/Button';
import Card from './ui/Card';
import Badge from './ui/Badge';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'assistant';
  timestamp: Date;
}

export default function AssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Hello Doctor! How can I assist you today?',
      sender: 'assistant',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  
  // Suggestion chips
  const suggestions = [
    "Patient summary",
    "Medical history",
    "Lab results",
    "Treatment options",
    "Medication info"
  ];

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const toggleWidget = () => {
    setIsOpen(!isOpen);
    setIsMinimized(false);
  };

  const toggleMinimize = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMinimized(!isMinimized);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleSendMessage = () => {
    if (inputValue.trim() === '') return;

    const newUserMessage: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setInputValue('');
    setIsTyping(true);

    // Simulate assistant response
    setTimeout(() => {
      const assistantResponses = [
        "I'll help you with that right away.",
        "Let me find that information for you.",
        "Here's what I found on that topic.",
        "I've analyzed the patient data for you.",
        "Based on the medical history, here's my analysis.",
      ];
      
      const randomResponse = assistantResponses[Math.floor(Math.random() * assistantResponses.length)];
      
      const newAssistantMessage: Message = {
        id: Date.now().toString(),
        text: randomResponse,
        sender: 'assistant',
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, newAssistantMessage]);
      setIsTyping(false);
    }, 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    const newUserMessage: Message = {
      id: Date.now().toString(),
      text: suggestion,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setIsTyping(true);

    // Simulate assistant response for suggestions
    setTimeout(() => {
      let response = "";
      
      switch(suggestion) {
        case "Patient summary":
          response = "Here's the summary for John Doe: 45-year-old male with hypertension and type 2 diabetes. Last visit was 3 weeks ago for routine check-up.";
          break;
        case "Medical history":
          response = "John Doe's medical history includes: Diagnosed with type 2 diabetes in 2018, hypertension since 2015, cholesterol under control with medication, appendectomy in 2010.";
          break;
        case "Lab results":
          response = "Latest lab results from June 2023: HbA1c: 7.2%, Blood pressure: 138/82, Cholesterol: LDL 110, HDL 48, Total 185.";
          break;
        case "Treatment options":
          response = "Current treatment includes metformin 1000mg twice daily, lisinopril 10mg once daily. Consider adjusting metformin dosage or adding a second diabetes medication if HbA1c remains above target.";
          break;
        case "Medication info":
          response = "Current medications: Metformin 1000mg (twice daily, with meals), Lisinopril 10mg (once daily), Atorvastatin 20mg (once daily, evening). No known drug allergies.";
          break;
        default:
          response = "I'll find that information for you right away.";
      }
      
      const newAssistantMessage: Message = {
        id: Date.now().toString(),
        text: response,
        sender: 'assistant',
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, newAssistantMessage]);
      setIsTyping(false);
    }, 1500);
  };

  return (
    <>
      {/* Chat Toggle Button */}
      <button
        onClick={toggleWidget}
        className="fixed right-6 bottom-6 z-50 flex items-center justify-center p-4 rounded-full bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 hover:rotate-[-5deg] group"
        aria-label="Toggle Assistant"
      >
        {isOpen ? (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <div className="relative">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 transition-all duration-300 group-hover:opacity-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 absolute inset-0 transform transition-all duration-300 group-hover:rotate-180 opacity-0 group-hover:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        )}
        {!isOpen && (
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center animate-pulse">1</span>
        )}
      </button>

      {/* Chat Widget */}
      {isOpen && (
        <div 
          className={`fixed right-6 bottom-24 z-50 w-80 sm:w-96 transition-all duration-300 transform ${isMinimized ? 'h-14' : 'h-[500px]'}`} 
          style={{
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          }}
        >
          <Card 
            variant="gradient" 
            className="h-full flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-[#075985] via-[#0284c7] to-[#0ea5e9] text-white flex items-center justify-between border-b border-[#38bdf8]/30">
              <div className="flex items-center">
                <div className="relative mr-3">
                  <div className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                  </div>
                  <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-green-400 border-2 border-white animate-pulse"></span>
                </div>
                <div>
                  <h3 className="font-medium text-sm">Medical Assistant</h3>
                  <p className="text-xs text-[#bae6fd]">Powered by Vita AI</p>
                </div>
              </div>
              <div className="flex space-x-1">
                <button 
                  onClick={toggleMinimize} 
                  className="p-1 rounded-full hover:bg-white/20 transition-colors duration-200"
                  aria-label={isMinimized ? "Expand" : "Minimize"}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isMinimized ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} />
                  </svg>
                </button>
                <button 
                  onClick={toggleWidget} 
                  className="p-1 rounded-full hover:bg-white/20 transition-colors duration-200"
                  aria-label="Close"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 bg-gradient-to-b from-white to-[#f0f9ff] scrollbar-custom">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`mb-4 max-w-[85%] ${
                        message.sender === 'user' ? 'ml-auto' : 'mr-auto'
                      }`}
                    >
                      <div
                        className={`rounded-2xl p-3 shadow-sm ${
                          message.sender === 'user'
                            ? 'bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] text-white'
                            : 'bg-white border border-[#e0f2fe] text-[#0c4a6e]'
                        }`}
                      >
                        <p className="text-sm">{message.text}</p>
                      </div>
                      <div
                        className={`text-xs mt-1 text-gray-500 ${
                          message.sender === 'user' ? 'text-right' : 'text-left'
                        }`}
                      >
                        {message.timestamp.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="mb-4 max-w-[85%] mr-auto">
                      <div className="rounded-2xl p-3 bg-white border border-[#e0f2fe] text-[#0c4a6e] shadow-sm">
                        <div className="flex space-x-1 items-center h-6">
                          <div className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce" style={{ animationDelay: '0ms' }}></div>
                          <div className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce" style={{ animationDelay: '150ms' }}></div>
                          <div className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce" style={{ animationDelay: '300ms' }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Suggestion Chips */}
                <div className="px-4 pb-2 pt-1 bg-white border-t border-[#e0f2fe] overflow-x-auto scrollbar-none">
                  <div className="flex space-x-2">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => handleSuggestionClick(suggestion)}
                        className="cursor-pointer whitespace-nowrap animate-fade-in py-1.5 px-3 text-xs bg-gray-100 text-gray-800 border border-gray-200 rounded-full hover:bg-[#0ea5e9] hover:text-white transition-colors duration-200"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Input */}
                <div className="p-3 border-t border-[#e0f2fe] bg-white">
                  <div className="flex items-center border border-[#e0f2fe] focus-within:border-[#0ea5e9] rounded-full px-3 py-1.5 bg-white overflow-hidden shadow-sm transition-colors duration-200">
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputValue}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      placeholder="Type your question..."
                      className="flex-1 outline-none text-sm text-[#0c4a6e] placeholder-[#94a3b8] bg-transparent py-0.5"
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={inputValue.trim() === ''}
                      className={`ml-2 p-1.5 rounded-full ${
                        inputValue.trim() === ''
                          ? 'text-[#94a3b8] cursor-not-allowed'
                          : 'text-white bg-[#0ea5e9] hover:bg-[#0284c7] transform hover:scale-105 transition-all duration-200'
                      }`}
                      aria-label="Send message"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </>
            )}
          </Card>
        </div>
      )}
    </>
  );
} 