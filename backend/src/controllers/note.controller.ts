import { Response, NextFunction } from 'express';
import { addNote, updateNote, getLeadNotes } from '../services/note.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export const handleAddNote = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user!;
    const leadId = req.params.id;
    const { content } = req.body;

    const note = await addNote(user, leadId, content);
    res.status(201).json({
      success: true,
      data: { note }
    });
  } catch (error) {
    next(error);
  }
};

export const handleUpdateNote = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user!;
    const noteId = req.params.id;
    const { content } = req.body;

    const note = await updateNote(user, noteId, content);
    res.status(200).json({
      success: true,
      data: { note }
    });
  } catch (error) {
    next(error);
  }
};

export const handleGetLeadNotes = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user!;
    const leadId = req.params.id;

    const notes = await getLeadNotes(user, leadId);
    res.status(200).json({
      success: true,
      data: { notes }
    });
  } catch (error) {
    next(error);
  }
};
