import React from 'react';
import { 
  Box, 
  Text, 
  Flex, 
  Badge, 
  VStack, 
  HStack, 
  Heading,
  Divider,
  SimpleGrid 
} from '@chakra-ui/react';
import { 
  SymptomSeverity, 
  SymptomCollectionWithPatient,
  RecommendedAction 
} from '../../types/symptomCollection';
import SymptomCard from './SymptomCard';

interface SymptomCollectionSummaryProps {
  symptomCollection: SymptomCollectionWithPatient;
}

const getRecommendationColor = (action?: RecommendedAction): string => {
  switch (action) {
    case RecommendedAction.SELF_CARE:
      return 'green';
    case RecommendedAction.APPOINTMENT:
      return 'blue';
    case RecommendedAction.URGENT_CARE:
      return 'orange';
    case RecommendedAction.EMERGENCY:
      return 'red';
    default:
      return 'gray';
  }
};

const formatRecommendation = (action?: RecommendedAction): string => {
  if (!action) return 'No recommendation';
  
  switch (action) {
    case RecommendedAction.SELF_CARE:
      return 'Self Care';
    case RecommendedAction.APPOINTMENT:
      return 'Schedule Appointment';
    case RecommendedAction.URGENT_CARE:
      return 'Seek Urgent Care';
    case RecommendedAction.EMERGENCY:
      return 'Seek Emergency Care';
    default:
      return action;
  }
};

const getSeverityColor = (severity: SymptomSeverity): string => {
  switch (severity) {
    case SymptomSeverity.MINOR:
      return 'green';
    case SymptomSeverity.MODERATE:
      return 'yellow';
    case SymptomSeverity.SEVERE:
      return 'orange';
    case SymptomSeverity.URGENT:
      return 'red';
    default:
      return 'gray';
  }
};

const SymptomCollectionSummary: React.FC<SymptomCollectionSummaryProps> = ({ symptomCollection }) => {
  const { 
    symptoms, 
    vitalConcerns, 
    context, 
    recommendedAction, 
    createdAt,
    patient 
  } = symptomCollection;
  
  // Find the highest severity among all symptoms
  const highestSeverity = symptoms.reduce((highest, symptom) => {
    const severityValues = {
      [SymptomSeverity.MINOR]: 1,
      [SymptomSeverity.MODERATE]: 2,
      [SymptomSeverity.SEVERE]: 3,
      [SymptomSeverity.URGENT]: 4
    };
    
    return severityValues[symptom.severity] > severityValues[highest] 
      ? symptom.severity 
      : highest;
  }, SymptomSeverity.MINOR);
  
  return (
    <Box>
      <Box 
        borderWidth="1px" 
        borderRadius="lg" 
        overflow="hidden" 
        boxShadow="base" 
        mb={6}
      >
        <Box p={4} bg="gray.50">
          <Flex justify="space-between" align="center">
            <Heading size="md">Patient Information</Heading>
            <Badge colorScheme="purple" fontSize="0.8em" p={2} borderRadius="md">
              {new Date(createdAt).toLocaleString()}
            </Badge>
          </Flex>
        </Box>
        <Box p={4}>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <Box>
              <Text fontWeight="bold">Name:</Text>
              <Text>{patient.name}</Text>
            </Box>
            <Box>
              <Text fontWeight="bold">Age:</Text>
              <Text>{patient.age}</Text>
            </Box>
            <Box>
              <Text fontWeight="bold">Gender:</Text>
              <Text>{patient.gender}</Text>
            </Box>
            <Box>
              <Text fontWeight="bold">ID:</Text>
              <Text>{patient.id}</Text>
            </Box>
          </SimpleGrid>
        </Box>
      </Box>
      
      <Box 
        borderWidth="1px" 
        borderRadius="lg" 
        overflow="hidden" 
        boxShadow="base" 
        mb={6}
      >
        <Box p={4} bg="gray.50">
          <Flex justify="space-between" align="center">
            <Heading size="md">Assessment Summary</Heading>
            <HStack spacing={2}>
              <Badge colorScheme={getRecommendationColor(recommendedAction)} p={2} borderRadius="md">
                {formatRecommendation(recommendedAction)}
              </Badge>
              <Badge 
                colorScheme={getSeverityColor(highestSeverity)} 
                p={2} 
                borderRadius="md"
              >
                Highest Severity: {highestSeverity.charAt(0).toUpperCase() + highestSeverity.slice(1)}
              </Badge>
            </HStack>
          </Flex>
        </Box>
        <Box p={4}>
          {context && (
            <>
              <Heading size="sm" mb={2}>Context</Heading>
              <Text mb={4}>{context}</Text>
              <Divider my={4} />
            </>
          )}
          
          {vitalConcerns && vitalConcerns.length > 0 && (
            <>
              <Heading size="sm" mb={2}>Vital Concerns</Heading>
              <VStack align="stretch" spacing={2} mb={4}>
                {vitalConcerns.map((concern, idx) => (
                  <Box 
                    key={idx} 
                    p={3} 
                    borderRadius="md" 
                    bg="red.50" 
                    borderLeft="4px solid" 
                    borderColor="red.500"
                  >
                    <Text>{concern}</Text>
                  </Box>
                ))}
              </VStack>
              <Divider my={4} />
            </>
          )}
        </Box>
      </Box>
      
      <Heading size="md" mb={4}>Symptoms ({symptoms.length})</Heading>
      {symptoms.map((symptom, index) => (
        <SymptomCard 
          key={`${symptom.name}-${index}`}
          symptom={symptom}
          index={index}
        />
      ))}
    </Box>
  );
};

export default SymptomCollectionSummary; 