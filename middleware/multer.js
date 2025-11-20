const multer = require("multer");
const path = require("path");

module.exports = multer({
  storage: multer.diskStorage({}),
  fileFilter: (req, file, cb) => {
    // Check MIME type
    const allowedMimes = ["image/jpeg", "image/jpg", "image/png"];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("File type is not supported. Please upload a JPG or PNG image."), false);
    }
  },
});