import mongoose from 'mongoose';
import InterviewSession from '../models/InterviewSession.js';
import JobRole from '../models/JobRole.js';
import {
  evaluateInterviewAnswer,
  generateInterviewQuestion,
} from '../services/llm.service.js';

const TOTAL_QUESTIONS = 5;

export async function startInterview(req, res, next) {
  try {
    const { jobRoleId } = req.body;

    const jobRole = await JobRole.findOne({
      _id: jobRoleId,
      isActive: true,
    }).lean();

    if (!jobRole) {
      return res.status(404).json({
        success: false,
        message: 'Active job role not found.',
      });
    }

    const firstQuestion = await generateInterviewQuestion({
      jobRole,
      previousTurns: [],
    });

    const session = await InterviewSession.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      status: 'in_progress',
      turns: [{ question: firstQuestion }],
    });

    const populated = await InterviewSession.findById(session._id)
      .populate('jobRoleId', 'title company requiredSkills')
      .lean();

    return res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitAnswer(req, res, next) {
  try {
    const { id } = req.params;
    const { answer } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid interview session ID format.',
      });
    }

    const session = await InterviewSession.findById(id).populate(
      'jobRoleId',
      'title company requiredSkills description'
    );

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Interview session not found.',
      });
    }

    if (session.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not own this interview session.',
      });
    }

    if (session.status !== 'in_progress' || session.turns.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'This interview session is already completed.',
      });
    }

    const lastTurn = session.turns[session.turns.length - 1];
    const jobRole = session.jobRoleId;

    const evaluation = await evaluateInterviewAnswer({
      jobRole,
      question: lastTurn.question,
      answer,
    });

    lastTurn.answer = answer;
    lastTurn.score = evaluation.score;
    lastTurn.feedback = evaluation.feedback;

    if (session.turns.length < TOTAL_QUESTIONS) {
      const nextQuestion = await generateInterviewQuestion({
        jobRole,
        previousTurns: session.turns,
      });
      session.turns.push({ question: nextQuestion });
    } else {
      session.status = 'completed';
      const totalScore = session.turns.reduce(
        (sum, turn) => sum + Number(turn.score || 0),
        0
      );
      session.overallScore = Math.min(
        100,
        Math.max(0, Math.round((totalScore / session.turns.length) * 10))
      );
    }

    await session.save();

    return res.status(200).json({
      success: true,
      data: session,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyInterviews(req, res, next) {
  try {
    const sessions = await InterviewSession.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company')
      .lean();

    return res.status(200).json({
      success: true,
      data: sessions,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getInterviewById(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid interview session ID format.',
      });
    }

    const session = await InterviewSession.findById(id)
      .populate('jobRoleId', 'title company requiredSkills')
      .lean();

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Interview session not found.',
      });
    }

    if (session.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not own this interview session.',
      });
    }

    return res.status(200).json({
      success: true,
      data: session,
    });
  } catch (err) {
    return next(err);
  }
}
