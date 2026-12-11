const {createMsg, getMyMsgs, replyToMsg} 
    = require("../services/messageService");

async function createMsgController(req, res, next) {
    try {
        const message = await createMsg(req.account.account_id, req.body);

        // created
        res.status(201).json(message);
    } catch(error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message,
            });
        }

        next(error);
    }
}

async function getMyMsgsController(req, res, next) {
    try {
        const messages = await getMyMsgs(req.account.account_id);
        res.json(messages);
    } catch(error) {
        next(error);
    }
}

async function replyToMsgController(req, res, next) {
    try {
        const message = await replyToMsg(req.account.account_id, req.params.messageId, 
            req.body.reply_text);
        res.json(message);
    } catch(error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message,
            });
        }

        next(error);
    }
}

module.exports = {
    createMsgController,
    getMyMsgsController,
    replyToMsgController,
};