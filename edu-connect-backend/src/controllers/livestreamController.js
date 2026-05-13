const mediasoupService = require('../services/mediasoupService');

const getLivestreamStatus = (_req, res) => {
    res.json({
        streams: mediasoupService.getActiveStreams(),
    });
};

const getLivestreamRoomStatus = (req, res) => {
    res.json(mediasoupService.getRoomStatus(req.params.roomId));
};

module.exports = {
    getLivestreamStatus,
    getLivestreamRoomStatus,
};
