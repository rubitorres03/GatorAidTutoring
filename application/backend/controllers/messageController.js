const {createMsg, getMyMsgs, replyToMsg, deleteMsg } 
    = require("../services/messageService");

async function createMsgController(req, res, next) {
    try {
        // a request with no JSON body has no req.body
        const message = await createMsg(req.account.account_id, req.body || {});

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
            req.body?.reply_text);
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

async function deleteMsgController(req, res, next) {
    try {
        const msgId = Number(req.params.messageId);

        if(!Number.isInteger(msgId) || msgId <= 0) {
            return res.status(400).json({
                error: "Invalid message ID",
            });
        }

        await deleteMsg(req.account.account_id, msgId);

        // ok, no content
        res.status(204).send();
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
    deleteMsgController
};