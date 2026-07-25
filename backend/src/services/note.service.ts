import { Types } from 'mongoose';
import { Note, INote } from '../models/Note';
import { IUser } from '../models/User';
import { AppError } from '../middleware/errorHandler';
import { getLeadById } from './lead.service';
import { logActivity } from './activity.service';

export const addNote = async (
  currentUser: IUser,
  leadId: string,
  content: string
): Promise<INote> => {
  if (!content || content.trim() === '') {
    const error: AppError = new Error('Note content cannot be empty.');
    error.statusCode = 400;
    error.code = 'VALIDATION_ERROR';
    throw error;
  }

  // Ensures user has access to the lead first
  const lead = await getLeadById(currentUser, leadId);

  const note = await Note.create({
    leadId: lead._id,
    authorId: currentUser._id,
    content: content.trim()
  });

  await logActivity({
    leadId: lead._id,
    actorId: currentUser._id,
    action: 'NOTE_ADDED',
    details: {
      note: `Added note: "${content.substring(0, 50)}${content.length > 50 ? '...' : ''}"`
    }
  });

  return note.populate('authorId', 'name email role');
};

export const updateNote = async (
  currentUser: IUser,
  noteId: string,
  content: string
): Promise<INote> => {
  if (!Types.ObjectId.isValid(noteId)) {
    const error: AppError = new Error('Invalid note ID format.');
    error.statusCode = 400;
    error.code = 'INVALID_ID';
    throw error;
  }

  if (!content || content.trim() === '') {
    const error: AppError = new Error('Note content cannot be empty.');
    error.statusCode = 400;
    error.code = 'VALIDATION_ERROR';
    throw error;
  }

  const note = await Note.findById(noteId);
  if (!note) {
    const error: AppError = new Error('Note not found.');
    error.statusCode = 404;
    error.code = 'NOT_FOUND';
    throw error;
  }

  // Authorization check: note editable only by author or admin
  const isAuthor = note.authorId.toString() === currentUser._id.toString();
  const isAdmin = currentUser.role === 'admin';

  if (!isAuthor && !isAdmin) {
    const error: AppError = new Error('Access denied. Only the author or an admin can edit this note.');
    error.statusCode = 403;
    error.code = 'FORBIDDEN';
    throw error;
  }

  const oldContent = note.content;
  note.content = content.trim();
  await note.save();

  await logActivity({
    leadId: note.leadId,
    actorId: currentUser._id,
    action: 'NOTE_UPDATED',
    details: {
      oldValue: oldContent,
      newValue: note.content,
      note: 'Updated note content'
    }
  });

  return note.populate('authorId', 'name email role');
};

export const getLeadNotes = async (currentUser: IUser, leadId: string): Promise<INote[]> => {
  // Verifies lead access first
  await getLeadById(currentUser, leadId);

  return Note.find({ leadId })
    .populate('authorId', 'name email role')
    .sort({ createdAt: -1 });
};
