const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const { createMsgController, getMyMsgsController, replyToMsgController, deleteMsgController} 
    = require("../controllers/messageController");

const router = express.Router();

router.use(requireAuth);

// send message
router.post("/", createMsgController);
// send reply
router.post("/:messageId/reply", replyToMsgController);

// get all messages for logged in user
router.get("/", getMyMsgsController);

// delete message
router.delete('/:messageId', deleteMsgController);

module.exports = router;