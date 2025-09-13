import { useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";
import { v6 } from "uuid";
import circle from "./assets/circle.svg";
import cross from "./assets/cross.svg";
import copy from "./assets/copy.svg";

import "./App.less";

function App() {
  const [sock, setSock] = useState(undefined);
  const [board, setBoard] = useState(undefined);
  const [playerIcon, setPlayerIcon] = useState(""); //x, o, s
  const [currPlayer, setCurrPlayer] = useState(undefined);
  const [winner, setWinner] = useState(undefined);
  const [userName, setUserName] = useState("");
  const userID = useRef(v6());
  const [room, setRoom] = useState("");
  const [roomInput, setRoomInput] = useState("");
  const [opponentName, setOpponentName] = useState("");
  const [opponentID, setOpponentID] = useState("");
  const [gameID, setGameID] = useState("")

  useEffect(() => {
    setBoard(initBoard());
  }, []);

  const initBoard = () => {
    const b = [];
    for (let i = 0; i < 9; i++) {
      b.push("");
    }
    return b;
  };

  const connectToServer = () => {
    if (sock) return;
    const socket = io("ws://localhost:4000", {
      auth: { userID: userID.current, userName },
    });

    socket.on("connect", () => {
      console.log("WebSocket connected");
      socket.on("INIT_RESPONSE", (init) => {
        setOpponentName(init.opponentName);
        setOpponentID(init.opponentID);
        setBoard(init.board);
        setWinner(undefined);
        setPlayerIcon(init.piece);
        setCurrPlayer(init.currPlayer);
        setGameID(init.gameID)
      });
      socket.on("BOARD", (serverBoard) => {
        setBoard(serverBoard.board);
      });
      socket.on("CURR_PLAYER", (currPlayer) => {
        setCurrPlayer(currPlayer.currPlayer);
      });
      socket.on("ASSIGNMENT", (piece) => {
        setPlayerIcon(piece.piece);
      });
      socket.on("END", (winner) => {
        setWinner(winner.winner);
      });
    });
    setSock(socket);
  };

  const handleConnectionClick = () => {
    if (sock) {
      console.log("Disconnecting");
      sock.disconnect();
      setSock(undefined);
      setCurrPlayer("");
      setPlayerIcon("");
      setWinner("");
      setBoard(initBoard());
      setRoomInput("");
      setRoom("");
      setOpponentName("");
      setOpponentID("");
      setGameID("")
    } else {
      console.log("Connecting");
      connectToServer();
    }
  };

  const handleCellClick = (id) => {
    if (winner || currPlayer !== playerIcon) return;
    const boardClone = structuredClone(board);
    if (boardClone[id] !== "") return;
    boardClone[id] = playerIcon;
    setBoard(boardClone);
    sock.emit("MOVE", { movePos: id, moveIcon: playerIcon, to: opponentID, gameID });
  };

  const getIcon = (place) => {
    if (place === "x") return <img className="board-icon" src={cross} />;
    if (place === "o") return <img className="board-icon" src={circle} />;
    return;
  };

  const renderBoard = () => {
    if (!board) return;
    const cells = [];
    for (let i = 0; i < 9; i++) {
      const el = (
        <div
          className="cell"
          key={`cell-${i}`}
          onClick={() => handleCellClick(i)}
        >
          {getIcon(board[i])}
        </div>
      );
      cells.push(el);
    }
    return cells;
  };

  const handleRoomCopy = () => {
    navigator.clipboard.writeText(room);
  };

  const handleJoin = (host = false) => {
    if (host) {
      setRoom(userID.current);
    } else {
      setRoom(roomInput);
      sock.emit("JOIN_ROOM", { room: roomInput, requester: userID.current });
    }
  };

  return (
    <div id="app-container">
      <div id="board-container">
        <div id="board-info">
          <div id="board-input">
            <label>{sock ? "PLAYING AS: " : "ENTER USER NAME:"}</label>
            {!sock && (
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
              />
            )}
            {sock && (
              <div id="name-label">
                {userName} {playerIcon ? ` (${playerIcon})` : ""}
              </div>
            )}
          </div>
          {sock && room && playerIcon && !winner && (
            <div>{playerIcon === currPlayer ? "YOUR TURN" : "THIER TURN"}</div>
          )}
          {sock && winner && (
            <div>{playerIcon === winner ? "YOU WIN :)" : "THEY WON :("}</div>
          )}
          <button
            onClick={handleConnectionClick}
            disabled={userName.length < 1}
          >
            {sock ? "DISCONNECT" : "CONNECT"}
          </button>
        </div>

        {sock && room && <div id="board">{renderBoard()}</div>}
        {winner && (
          <div id="rematch-container">
            <button>PLAY AGAIN?</button>
          </div>
        )}
      </div>
      {sock && (
        <div id="bottom-info">
          <div id="user-info">
            <div>CONNECTED ✅</div>
            {opponentName && <div>OPPONENT'S NAME: {opponentName}</div>}
          </div>
          {!room && (
            <div id="join-host-container">
              <button onClick={() => handleJoin(true)}>HOST</button>
              <div>OR</div>
              <button
                disabled={roomInput.length < 1}
                onClick={() => handleJoin()}
              >
                JOIN
              </button>
              <input
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
              />
            </div>
          )}
          {room && (
            <div id="room-id" onClick={handleRoomCopy}>
              <div>ROOM ID: {room}</div>
              <img src={copy} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
