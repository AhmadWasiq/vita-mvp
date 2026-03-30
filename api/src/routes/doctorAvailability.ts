import express from 'express';
import { authenticate } from '../middleware/auth';
import * as doctorAvailabilityController from '../controllers/doctorAvailability';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Doctor Availability
 *   description: Doctor availability management
 */

/**
 * @swagger
 * /api/doctor-availability:
 *   post:
 *     summary: Set doctor availability for a specific date
 *     tags: [Doctor Availability]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - date
 *               - slots
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *               slots:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     startTime:
 *                       type: string
 *                       format: time
 *                     endTime:
 *                       type: string
 *                       format: time
 *                     isAvailable:
 *                       type: boolean
 */
router.post('/', authenticate, doctorAvailabilityController.setDoctorAvailability);

/**
 * @swagger
 * /api/doctor-availability:
 *   get:
 *     summary: Get doctor availability for a specific date
 *     tags: [Doctor Availability]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 */
router.get('/', authenticate, doctorAvailabilityController.getDoctorAvailability);

export default router; 