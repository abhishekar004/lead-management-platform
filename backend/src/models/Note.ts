import { Schema, model, Document, Types } from 'mongoose';

export interface INote extends Document {
  _id: Types.ObjectId;
  leadId: Types.ObjectId;
  authorId: Types.ObjectId;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

const noteSchema = new Schema<INote>(
  {
    leadId: {
      type: Schema.Types.ObjectId,
      ref: 'Lead',
      required: [true, 'Lead ID is required'],
      index: true
    },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author ID is required'],
      index: true
    },
    content: {
      type: String,
      required: [true, 'Note content is required'],
      trim: true
    }
  },
  {
    timestamps: true
  }
);

noteSchema.index({ leadId: 1, createdAt: -1 });

export const Note = model<INote>('Note', noteSchema);
