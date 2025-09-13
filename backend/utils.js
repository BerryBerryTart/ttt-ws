const initBoard = () => {
  const b = [];
  for (let i = 0; i < 9; i++) {
    b.push("");
  }
  return b;
};

const winCheck = (piece, board) => {
  // rows
  for (let i = 0; i < 9; i = i + 3) {
    if (board[i] === piece && board[i + 1] === piece && board[i + 2] === piece)
      return true;
  }

  //cols
  for (let i = 0; i < 3; i++) {
    if (board[i] === piece && board[i + 3] === piece && board[i + 6] === piece)
      return true;
  }

  //diag
  if (board[0] === piece && board[4] === piece && board[8] === piece)
    return true;
  if (board[6] === piece && board[4] === piece && board[2] === piece)
    return true;
  return false;
};

export { initBoard, winCheck };
