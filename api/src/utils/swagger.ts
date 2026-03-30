/**
 * Swagger Configuration
 * 
 * Configures Swagger/OpenAPI documentation for the API.
 */

import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUI from 'swagger-ui-express';
import { Express } from 'express';
import { createLogger } from './logger';

const logger = createLogger('swagger');

// Swagger definition
const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Vita Healthcare API',
    version: '1.0.0',
    description: 'API documentation for the Vita Healthcare application',
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
    contact: {
      name: 'Vita Healthcare Support',
      url: 'https://vitahealthcare.com',
      email: 'support@vitahealthcare.com',
    },
  },
  servers: [
    {
      url: '/api',
      description: 'API base URL',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
};

// Options for the swagger docs
const options = {
  swaggerDefinition,
  // Paths to files containing OpenAPI definitions
  apis: [
    './src/routes/*.ts',
    './src/routes/*.js',
    './src/models/*.ts',
    './src/models/*.js',
  ],
};

// Initialize swagger-jsdoc
const swaggerSpec = swaggerJSDoc(options);

/**
 * Configure Swagger middleware for Express
 */
export function setupSwagger(app: Express): void {
  // Serve swagger docs
  app.use(
    '/api/docs',
    swaggerUI.serve,
    swaggerUI.setup(swaggerSpec, {
      explorer: true,
    })
  );

  // Serve swagger spec as JSON
  app.get('/api/swagger.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  logger.info('Swagger documentation available at /api/docs');
}

export default {
  setupSwagger,
  swaggerSpec,
}; 