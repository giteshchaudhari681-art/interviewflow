import mongoose, { Schema, Document } from 'mongoose';

export interface IInterviewResponse extends Document {
  interviewId: string;
  question: string;
  answer: string;
  metadata: Record<string, any>;
  createdAt: Date;
}

const InterviewResponseSchema: Schema = new Schema({
  interviewId: { type: String, required: true },
  question: { type: String, required: true },
  answer: { type: String, required: true },
  metadata: { type: Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now },
});

export const InterviewResponse = mongoose.model<IInterviewResponse>('InterviewResponse', InterviewResponseSchema);
