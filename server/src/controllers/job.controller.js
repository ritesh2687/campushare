import mongoose from 'mongoose';
import JobRole from '../models/JobRole.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getJobs(req, res, next) {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.validatedQuery || req.query;

    const filter = { isActive: true };

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { title: regex },
        { company: regex },
        { requiredSkills: regex },
      ];
    }

    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      JobRole.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      JobRole.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return res.status(200).json({
      success: true,
      data: {
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createJob(req, res, next) {
  try {
    const job = await JobRole.create({
      ...req.body,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      data: job,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateJob(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job role ID format.',
      });
    }

    const updated = await JobRole.findOneAndUpdate(
      { _id: id, isActive: true },
      req.body,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Active job role not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deactivateJob(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job role ID format.',
      });
    }

    const deactivated = await JobRole.findOneAndUpdate(
      { _id: id, isActive: true },
      { isActive: false },
      { new: true }
    );

    if (!deactivated) {
      return res.status(404).json({
        success: false,
        message: 'Active job role not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Job role deactivated successfully.',
      data: deactivated,
    });
  } catch (err) {
    return next(err);
  }
}
