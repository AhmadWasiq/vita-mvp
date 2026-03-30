import React from 'react';

interface SpecialistRecommendationProps {
  recommendedSpecialty: string;
  alternateSpecialties?: string[];
  recommendedTimeframe: string;
  urgencyLevel: string;
  confidence: number;
  symptoms?: string[];
  riskFactors?: string[];
  chronicConditions?: string[];
  suggestedPreparation?: string[];
}

const SpecialistRecommendation: React.FC<SpecialistRecommendationProps> = ({
  recommendedSpecialty,
  alternateSpecialties = [],
  recommendedTimeframe,
  urgencyLevel,
  confidence,
  symptoms = [],
  riskFactors = [],
  chronicConditions = [],
  suggestedPreparation = []
}) => {
  // Format specialty name for display
  const formatSpecialtyName = (name: string) => {
    return name
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };
  
  // Get urgency color based on level
  const getUrgencyColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'emergency':
        return 'text-red-700 bg-red-50 border-red-200';
      case 'urgent':
        return 'text-orange-700 bg-orange-50 border-orange-200';
      case 'prompt':
        return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'routine':
      default:
        return 'text-green-700 bg-green-50 border-green-200';
    }
  };
  
  // Format confidence as percentage
  const confidencePercent = Math.round(confidence * 100);
  
  return (
    <div className="bg-white shadow overflow-hidden sm:rounded-lg border border-gray-200">
      <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
        <div>
          <h3 className="text-lg leading-6 font-medium text-gray-900">Specialist Recommendation</h3>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Based on automated analysis of patient description
          </p>
        </div>
        <div className={`px-3 py-1 rounded-full text-sm font-medium ${getUrgencyColor(urgencyLevel)} border`}>
          {urgencyLevel.charAt(0).toUpperCase() + urgencyLevel.slice(1)}
        </div>
      </div>
      
      <div className="border-t border-gray-200">
        <dl>
          <div className="bg-gray-50 px-4 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">Recommended Specialist</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2 font-semibold">
              {formatSpecialtyName(recommendedSpecialty)}
            </dd>
          </div>
          
          {alternateSpecialties.length > 0 && (
            <div className="bg-white px-4 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Alternative Options</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                {alternateSpecialties.map(specialty => (
                  <span key={specialty} className="inline-block mr-2 mb-1 px-2 py-1 bg-gray-100 rounded-md">
                    {formatSpecialtyName(specialty)}
                  </span>
                ))}
              </dd>
            </div>
          )}
          
          <div className="bg-gray-50 px-4 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">Recommended Timeframe</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
              {recommendedTimeframe}
            </dd>
          </div>
          
          <div className="bg-white px-4 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">Recommendation Confidence</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
              <div className="flex items-center">
                <div className="w-full bg-gray-200 rounded-full h-2.5 mr-2 max-w-md">
                  <div 
                    className={`h-2.5 rounded-full ${
                      confidencePercent > 80 ? 'bg-green-600' : 
                      confidencePercent > 60 ? 'bg-blue-600' : 
                      confidencePercent > 40 ? 'bg-yellow-400' : 'bg-red-600'
                    }`} 
                    style={{ width: `${confidencePercent}%` }}
                  ></div>
                </div>
                <span>{confidencePercent}%</span>
              </div>
            </dd>
          </div>
          
          {symptoms.length > 0 && (
            <div className="bg-gray-50 px-4 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Reported Symptoms</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                <div className="flex flex-wrap">
                  {symptoms.map(symptom => (
                    <span key={symptom} className="inline-block mr-2 mb-1 px-2 py-1 bg-indigo-100 text-indigo-800 rounded-md">
                      {symptom}
                    </span>
                  ))}
                </div>
              </dd>
            </div>
          )}
          
          {(riskFactors.length > 0 || chronicConditions.length > 0) && (
            <div className="bg-white px-4 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Risk Factors & Conditions</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                <div className="flex flex-wrap">
                  {riskFactors.map(factor => (
                    <span key={factor} className="inline-block mr-2 mb-1 px-2 py-1 bg-red-100 text-red-800 rounded-md">
                      {factor.replace('_', ' ')}
                    </span>
                  ))}
                  
                  {chronicConditions.map(condition => (
                    <span key={condition} className="inline-block mr-2 mb-1 px-2 py-1 bg-purple-100 text-purple-800 rounded-md">
                      {condition}
                    </span>
                  ))}
                </div>
              </dd>
            </div>
          )}
          
          {suggestedPreparation.length > 0 && (
            <div className="bg-gray-50 px-4 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Suggested Preparation</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                <ul className="list-disc pl-5">
                  {suggestedPreparation.map((item, i) => (
                    <li key={i} className="mb-1">{item}</li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
};

export default SpecialistRecommendation; 