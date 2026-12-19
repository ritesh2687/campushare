import multer from 'multer';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const storage = multer.memoryStorage();

function pdfFileFilter(req, file, cb) {
  if (file.mimetype !== 'application/pdf') {
    const error = new Error('Only PDF files (application/pdf) are allowed.');
    error.statusCode = 400;
    return cb(error, false);
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

export default upload;
