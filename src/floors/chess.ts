import { CHESS } from '../config';
import { type FloorDrawing, rect } from './shapes';

export function paintChess(d: FloorDrawing, W: number, H: number): void {
  const { square, frame, colors } = CHESS;
  const boardW = W - 2 * frame;
  const boardH = H - 2 * frame;
  // Whole squares only: stretch them a little so they fill the board exactly.
  const cols = Math.max(1, Math.round(boardW / square));
  const rows = Math.max(1, Math.round(boardH / square));
  const sw = boardW / cols;
  const sh = boardH / rows;

  d.fill(colors.frame, [rect(0, 0, W, H)]);
  d.fill(colors.light, [rect(frame, frame, boardW, boardH)]);

  // Dark squares, with a light one in the near-right corner like on a real chess board.
  const dark = [];
  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < rows; row++) {
      if ((cols - col + rows - row) % 2 === 1) dark.push(rect(frame + col * sw, frame + row * sh, sw, sh));
    }
  }
  d.fill(colors.dark, dark);

  d.stroke(colors.frameLine, 2, [rect(frame, frame, boardW, boardH)], { closed: true });
}
