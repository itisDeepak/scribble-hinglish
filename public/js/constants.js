// Shared between the browser (window.GAME_CONSTANTS) and the Node server (require).
(function (root, factory) {
  const constants = factory();
  if (typeof module === 'object' && module.exports) module.exports = constants;
  else root.GAME_CONSTANTS = constants;
})(typeof self !== 'undefined' ? self : this, function () {
  return {
    CANVAS_WIDTH: 800,
    CANVAS_HEIGHT: 600,
    PALETTE: [
      '#FFFFFF', '#C1C1C1', '#EF130B', '#FF7100', '#FFE400', '#00CC00', '#00FF91',
      '#00B2FF', '#231FD3', '#A300BA', '#DF69A7', '#FFAC8E', '#A0522D',
      '#000000', '#505050', '#740B07', '#C23800', '#E8A200', '#004619', '#00785D',
      '#00569E', '#0E0865', '#550069', '#873554', '#CC774D', '#63300D',
    ],
    BRUSH_SIZES: [4, 10, 20, 32, 44],
    AVATAR_COLORS: [
      '#EF130B', '#FF7100', '#FFE400', '#00CC00', '#00FF91', '#00B2FF', '#231FD3', '#A300BA',
      '#DF69A7', '#FFAC8E', '#A0522D', '#C1C1C1', '#56CE27', '#1E90FF', '#FF4F9A', '#7B5CFF',
      '#00C2A8', '#FFB300',
    ],
    AVATAR_EYES: 10,
    AVATAR_MOUTHS: 10,
    DRAW_TIMES: [15, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 150, 180, 210, 240],
    SETTING_LIMITS: {
      maxPlayers: [2, 20],
      drawTime: [15, 240],
      rounds: [2, 10],
      wordCount: [1, 5],
      hints: [0, 5],
    },
    MAX_CHAT_LENGTH: 100,
    MAX_NAME_LENGTH: 20,
  };
});
