// Boards of the free drawing page, kept in this browser only:
//   learn:dg:boards   [{ id, name, diagram, updatedAt }]
//   learn:dg:current  id of the open board
// openInPlayground() adds a board (from a lesson figure or a Mermaid example) and goes there.

import { readJSON, writeJSON } from '../storage';
import { emptyDiagram } from './model';

const KEY = 'learn:dg:boards';
const CURRENT = 'learn:dg:current';

export function loadBoards() {
  const list = readJSON(KEY, null);
  if (Array.isArray(list) && list.length) return list;
  return [{ id: 'b1', name: 'Bảng vẽ 1', diagram: emptyDiagram(), updatedAt: new Date().toISOString() }];
}

export function saveBoards(list) {
  writeJSON(KEY, list);
}

export const currentBoard = () => readJSON(CURRENT, null);
export const setCurrentBoard = (id) => writeJSON(CURRENT, id);

export function newBoardId(list) {
  let i = list.length + 1;
  while (list.some((b) => b.id === `b${i}`)) i += 1;
  return `b${i}`;
}

export function openInPlayground(name, diagram) {
  const list = loadBoards();
  const id = newBoardId(list);
  saveBoards([...list, { id, name, diagram, updatedAt: new Date().toISOString() }]);
  setCurrentBoard(id);
  window.location.hash = '#/diagram/playground';
}
