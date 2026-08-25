// Embedding vs referencing relationships
// Indexing for query performance (Mongo)

import mongoose, { Schema, Document } from 'mongoose';

export interface IInterviewResponse extends Document {
  interviewId: string;
  question: string;
  answer: string;
  metadata: Record<string, any>;
  createdAt: Date;
}

// Embedding vs referencing relationships: Embedded schema sub-document
const FeedbackSchema = new Schema({
  score: { type: Number, required: true },
  comment: { type: String, required: true }
});

const InterviewResponseSchema: Schema = new Schema({
  interviewId: { type: String, required: true, index: true },
  
  // Embedding vs referencing relationships: Embedded sub-documents array
  feedback: [FeedbackSchema],
  
  // Embedding vs referencing relationships: Referenced ObjectId linking to User model
  evaluatorId: { type: Schema.Types.ObjectId, ref: 'User' },

  question: { type: String, required: true },
  answer: { type: String, required: true },
  metadata: { type: Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now },
});

// Indexing for query performance (Mongo): Compound index on interviewId and createdAt
InterviewResponseSchema.index({ interviewId: 1, createdAt: -1 });

export const InterviewResponse = mongoose.model<IInterviewResponse>('InterviewResponse', InterviewResponseSchema);
