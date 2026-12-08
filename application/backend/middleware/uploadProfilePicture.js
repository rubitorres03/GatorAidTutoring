const multer = require("multer");
const { MAX_PICTURE_BYTES } = require("../services/profilePictureService");

// Reads a multipart/form-data upload with two files, "picture" and
// "thumbnail", into memory (req.files). Files are kept in memory, not on
// disk, because they are stored in the database right away.
const parseUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_PICTURE_BYTES, files: 2, fields: 5 },
}).fields([
    { name: "picture", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
]);

// Turns upload problems into clear 400 or 413 answers instead of server
// errors. Files are only held in memory, so any error here comes from the
// request itself (too large, unexpected fields, or a malformed upload).
function uploadProfilePicture(req, res, next) {
    parseUpload(req, res, (error) => {
        if (!error) return next();

        if (error.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({
                error: "The picture must be 10 MB or smaller.",
            });
        }

        res.status(400).json({
            error: "Send one picture file and one thumbnail file.",
        });
    });
}

module.exports = { uploadProfilePicture };
