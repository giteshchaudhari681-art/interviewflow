// Input sanitization & injection awareness
import { Request, Response, NextFunction } from 'express';

const sanitizeObject = (obj: any): void => {
  if (typeof obj !== 'object' || obj === null) return;
  
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$')) {
      delete obj[key]; // Remove MongoDB query operator injection attempts
    } else if (typeof obj[key] === 'string') {
      obj[key] = obj[key]
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/\$where/gi, '')
        .replace(/\$gt/gi, '')
        .replace(/\$ne/gi, '')
        .trim();
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeObject(obj[key]);
    }
  }
};

export const sanitizeInputs = (req: Request, res: Response, next: NextFunction) => {
  if (req.body) sanitizeObject(req.body);
  if (req.query) sanitizeObject(req.query);
  if (req.params) sanitizeObject(req.params);
  next();
};
