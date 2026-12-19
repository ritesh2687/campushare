import { createRequire } from 'node:module';
import JobRole from '../models/JobRole.js';
import ResumeScan from '../models/ResumeScan.js';
import { analyzeResumeWithLLM } from '../services/llm.service.js';

const require = createRequire(import.meta.url);

// Import internal parser directly to avoid pdf-parse's CommonJS debug self-test in ESM
let pdfParse;
try {
  pdfParse = require('pdf-parse/lib/pdf-parse.js');
} catch {
  const mod = require('pdf-parse');
  pdfParse = mod.default || mod;
}

export async function createScan(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a PDF resume file.',
      });
    }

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

    let extractedText = '';
    try {
      const parsedPdf = await pdfParse(req.file.buffer);
      extractedText = String(parsedPdf?.text || '').trim();
    } catch {
      return res.status(400).json({
        success: false,
        message: 'Failed to parse PDF file. Please upload a valid PDF resume.',
      });
    }

    if (extractedText.length < 20) {
      return res.status(400).json({
        success: false,
        message:
          'Could not extract readable text from this PDF. Please upload a text-based PDF resume.',
      });
    }

    const analysis = await analyzeResumeWithLLM({
      resumeText: extractedText,
      jobRole,
    });

    const scan = await ResumeScan.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      fileName: req.file.originalname,
      status: 'completed',
      heuristicScore: analysis.heuristicScore,
      matchedSkills: analysis.matchedSkills,
      missingSkills: analysis.missingSkills,
      feedback: analysis.feedback,
    });

    const populatedScan = await ResumeScan.findById(scan._id)
      .populate('jobRoleId', 'title company requiredSkills')
      .lean();

    return res.status(201).json({
      success: true,
      data: populatedScan,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyScans(req, res, next) {
  try {
    const scans = await ResumeScan.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company requiredSkills')
      .lean();

    return res.status(200).json({
      success: true,
      data: scans,
    });
  } catch (err) {
    return next(err);
  }
}
