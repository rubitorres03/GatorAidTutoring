const { findApprovedTutor, findApprovedListing, insertMsg, findMsgsForAcc, 
        findMsgById, addTutorReply, removeMsg} 
    = require("../repositories/messageRepository");

const TEXT_MAX = 600;

function errorWithStatus(msg, status) {
    const error = new Error(msg);
    error.status = status;
    return error;
}

function validId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function createMsg(studentAccId, data) {
    const tutorAccId = validId(data.tutor_account_id);

    // a message sent from a listing names it; left out or null means no listing
    const hasListing = data.tutor_listing_id !== undefined && data.tutor_listing_id !== null;
    const tutorListingId = hasListing ? validId(data.tutor_listing_id) : null;

    // trim message
    const text = typeof data.message_text === "string" ? data.message_text.trim() : "";

    // invalid tutor account id
    if(!tutorAccId) {
        throw errorWithStatus("That tutor could not be found.", 400);
    }

    // a tutor cannot message their own tutor profile
    if(tutorAccId === studentAccId) {
        throw errorWithStatus("You cannot send a message to yourself.", 400);
    }

    // a listing was named but its id is not a positive whole number
    if(hasListing && !tutorListingId) {
        throw errorWithStatus("Invalid listing ID.", 400);
    }

    // invalid text or too long
    if(!text || text.length > TEXT_MAX) {
        throw errorWithStatus(`Message must be between 1 and ${TEXT_MAX} characters.`, 400);
    }

    const tutor = await findApprovedTutor(tutorAccId);

    // tutor not approved
    if(!tutor) {
        throw errorWithStatus("That tutor could not be found or is not approved.", 404);
    }

    // if student is messaging from a listing, check validity
    if(tutorListingId) {
        const listing = await findApprovedListing(tutorListingId, tutorAccId);

        if(!listing) {
            throw errorWithStatus(
                "That listing does not belong to this tutor or is not approved.", 400
            );
        }
    }

    // ok, proceed :)
    const msgId = await insertMsg(studentAccId, tutorAccId, tutorListingId, text);

    return {
        message_id: msgId,
        student_account_id: studentAccId,
        tutor_account_id: tutorAccId,
        tutor_listing_id: tutorListingId,
        message_text: text,
        reply_text: null,
        reply_date: null,
    };
}

async function getMyMsgs(accId) {
    return findMsgsForAcc(accId);
}

async function replyToMsg(tutorAccId, msgId, data) {
    const numMsgId = validId(msgId);
    const text = typeof data === "string" ? data.trim() : "";

    // invalid message id
    if(!numMsgId) {
        throw errorWithStatus("Invalid message ID.", 400);
    }

    // invalid text or too long
    if(!text || text.length > TEXT_MAX) {
        throw errorWithStatus(`Reply must be between 1 and ${TEXT_MAX} characters.`, 400);
    }

    const message = await findMsgById(numMsgId);

    // doesn't exist in db or query fail
    if(!message) {
        throw errorWithStatus("Message not found.", 404);
    }

    // user unauthorized to access message thread
    if(message.tutor_account_id !== tutorAccId) {
        throw errorWithStatus("Only the intended tutor can reply to this message.", 403);
    }

    // reply already exists in db
    if(message.reply_text !== null) {
        throw errorWithStatus("This message already has a reply.", 409);
    }

    // ok, proceed :)
    await addTutorReply(numMsgId, tutorAccId, text);

    return findMsgById(numMsgId);
}

async function deleteMsg(accId, msgId) {
    const numAccId = validId(accId);
    const numMsgId = validId(msgId);

    // invalid account or message id
    if(!numAccId || !numMsgId) {
        throw errorWithStatus("Invalid message ID.", 400);
    }

    const deleted = await removeMsg(numMsgId, numAccId);

    // doesn't exist in db or query fail
    if(!deleted) {
        throw errorWithStatus("Message not found.", 404);
    }

    return true;
}

module.exports = {
    createMsg,
    getMyMsgs,
    replyToMsg,
    deleteMsg
};