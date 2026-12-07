// The shared frame for a wall game's cards over its field: Ready, Paused,
// Cleared, Ended and the restoring notice while a lost WebGL context comes
// back, letting the canvas's own cards take over while they show. A game
// projects its own Ready and Cleared bodies into the frame.

export {
  type BoardCardNewKind,
  type ClearedBoardCard,
  type EndedBoardCard,
  type PausedBoardCard,
  type ReadyBoardCard,
  type WallBoardCard,
  WallBoardCardComponent,
} from "./board_card/wall_board_card.component";
