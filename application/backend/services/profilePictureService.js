const {
    findAccountProfile,
    saveProfilePicture,
    deleteProfilePicture,
    findStoredPicture,
} = require("../repositories/accountRepository");
const { badRequest } = require("./validation");

// Size limits match the ACCOUNT columns: profile_picture is checked to be at
// most 10 MB, and profile_picture_thumbnail is a BLOB, which holds at most
// 65,535 bytes.
const MAX_PICTURE_BYTES = 10 * 1024 * 1024;
const MAX_THUMBNAIL_BYTES = 65535;

const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// The image type from the file's first bytes, or null for anything that is
// not a JPEG or PNG. The type the browser reports is ignored, since it is
// only a label and can be anything.
function detectImageType(buffer) {
    if (buffer.subarray(0, JPEG_SIGNATURE.length).equals(JPEG_SIGNATURE)) {
        return "image/jpeg";
    }

    if (buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
        return "image/png";
    }

    return null;
}

function payloadTooLarge(message) {
    const error = new Error(message);
    error.status = 413;
    return error;
}

// Saves an uploaded picture and the thumbnail the browser made from it.
// files is what the upload middleware parsed: { picture: [file], thumbnail: [file] }.
// Returns the updated account profile.
async function saveMyProfilePicture(accountId, files) {
    const picture = files?.picture?.[0];
    const thumbnail = files?.thumbnail?.[0];

    if (!picture || !thumbnail) {
        throw badRequest("Send both a picture file and a thumbnail file.");
    }

    const pictureType = detectImageType(picture.buffer);

    if (!pictureType) {
        throw badRequest("The picture must be a JPEG or PNG image.");
    }

    if (detectImageType(thumbnail.buffer) !== "image/jpeg") {
        throw badRequest("The thumbnail must be a JPEG image.");
    }

    if (picture.size > MAX_PICTURE_BYTES) {
        throw payloadTooLarge("The picture must be 10 MB or smaller.");
    }

    if (thumbnail.size > MAX_THUMBNAIL_BYTES) {
        throw payloadTooLarge("The thumbnail must be 65,535 bytes or smaller.");
    }

    const saved = await saveProfilePicture(accountId, {
        picture: picture.buffer,
        pictureType,
        thumbnail: thumbnail.buffer,
    });

    if (!saved) {
        const error = new Error("Account not found.");
        error.status = 404;
        throw error;
    }

    return findAccountProfile(accountId);
}

// Removes the logged-in account's picture and thumbnail. Returns the updated
// account profile. Removing when there is no picture is not an error.
async function removeMyProfilePicture(accountId) {
    const removed = await deleteProfilePicture(accountId);

    if (!removed) {
        const error = new Error("Account not found.");
        error.status = 404;
        throw error;
    }

    return findAccountProfile(accountId);
}

// The picture or thumbnail of an account, as one viewer may see it, or null.
// The account's owner always sees their own picture. Anyone else, including
// a guest (a visitor with no account), only sees the picture of an account
// with an Approved tutor profile; student account profiles are private.
async function findPictureForViewer(viewerAccountId, accountId, size) {
    return findStoredPicture(accountId, size, {
        onlyApprovedTutor: viewerAccountId !== accountId,
    });
}

module.exports = {
    MAX_PICTURE_BYTES,
    saveMyProfilePicture,
    removeMyProfilePicture,
    findPictureForViewer,
};
