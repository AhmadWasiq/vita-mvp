import React from 'react';
import { Box, Text, Flex, Badge, VStack, HStack, Heading, Divider } from '@chakra-ui/react';
import { Symptom, SymptomSeverity } from '../../types/symptomCollection';

interface SymptomCardProps {
  symptom: Symptom;
  index: number;
}

const getSeverityColor = (severity: SymptomSeverity): string => {
  switch (severity) {
    case SymptomSeverity.MINOR:
      return 'green.500';
    case SymptomSeverity.MODERATE:
      return 'yellow.500';
    case SymptomSeverity.SEVERE:
      return 'orange.500';
    case SymptomSeverity.URGENT:
      return 'red.500';
    default:
      return 'gray.500';
  }
};

const SymptomCard: React.FC<SymptomCardProps> = ({ symptom, index }) => {
  return (
    <Box
      borderWidth="1px"
      borderRadius="lg"
      p={4}
      mb={4}
      boxShadow="sm"
      bg="white"
    >
      <Flex justify="space-between" align="center" mb={2}>
        <Heading size="md">
          {index + 1}. {symptom.name}
        </Heading>
        <Badge
          colorScheme={getSeverityColor(symptom.severity).split('.')[0]}
          fontSize="0.8em"
          px={2}
          py={1}
          borderRadius="full"
        >
          {symptom.severity.charAt(0).toUpperCase() + symptom.severity.slice(1)}
        </Badge>
      </Flex>
      
      <Divider my={2} />
      
      <VStack spacing={2} align="stretch">
        {symptom.description && (
          <Box>
            <Text fontWeight="bold" display="inline">Description: </Text>
            <Text display="inline">{symptom.description}</Text>
          </Box>
        )}
        
        {symptom.duration && (
          <Box>
            <Text fontWeight="bold" display="inline">Duration: </Text>
            <Text display="inline">{symptom.duration}</Text>
          </Box>
        )}
        
        {symptom.frequency && (
          <Box>
            <Text fontWeight="bold" display="inline">Frequency: </Text>
            <Text display="inline">{symptom.frequency}</Text>
          </Box>
        )}
        
        {symptom.location && (
          <Box>
            <Text fontWeight="bold" display="inline">Location: </Text>
            <Text display="inline">{symptom.location}</Text>
          </Box>
        )}
        
        {symptom.triggers && symptom.triggers.length > 0 && (
          <Box>
            <Text fontWeight="bold">Triggers:</Text>
            <HStack spacing={2} mt={1} flexWrap="wrap">
              {symptom.triggers.map((trigger, idx) => (
                <Badge key={idx} colorScheme="blue" variant="outline">
                  {trigger}
                </Badge>
              ))}
            </HStack>
          </Box>
        )}
        
        {symptom.relievingFactors && symptom.relievingFactors.length > 0 && (
          <Box>
            <Text fontWeight="bold">Relieving Factors:</Text>
            <HStack spacing={2} mt={1} flexWrap="wrap">
              {symptom.relievingFactors.map((factor, idx) => (
                <Badge key={idx} colorScheme="teal" variant="outline">
                  {factor}
                </Badge>
              ))}
            </HStack>
          </Box>
        )}
      </VStack>
    </Box>
  );
};

export default SymptomCard; 