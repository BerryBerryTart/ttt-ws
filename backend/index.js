import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import { initBoard, winCheck } from "./utils.js";
import { v6 } from "uuid";

const app = express();
const server = createServer(app); // http

const users = [];
const boards = [];

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

app.use(express.json());
app.use(cors());

io.on("connection", (socket) => {
  const auth = socket.handshake.auth;
  socket.userID = auth.userID;
  socket.userName = auth.userName;
  console.log(`${socket.userName} connected`);
  users.push({
    userID: auth.userID,
    userName: auth.userName,
    opponent: "",
    id: socket.id,
    gameID: "",
  });

  socket.on("JOIN_ROOM", (room) => {
    const board = initBoard();
    const roomID = room.room;
    const requesterID = room.requester;

    //get host obj
    const host = users.find((el) => el.userID === roomID);
    //TODO: handle if host doesn't exist

    //get requester obj
    const opp = users.find((el) => el.userID === requesterID);

    const gameID = v6();

    // set host's oppnent id to requester's id
    if (host) {
      host.opponent = opp.id;
      host.gameID = gameID;
      io.to(host.id).emit("INIT_RESPONSE", {
        opponentName: opp.userName,
        opponentID: opp.id,
        board,
        winner: undefined,
        piece: "x",
        currPlayer: "x",
        gameID,
      });
    }

    //set requester's opponent id to host's id
    if (opp) {
      opp.opponent = host.id;
      opp.gameID = gameID;
      io.to(opp.id).emit("INIT_RESPONSE", {
        opponentName: host.userName,
        opponentID: host.id,
        board,
        winner: undefined,
        piece: "o",
        currPlayer: "x",
        gameID,
      });
    }

    boards.push({ gameID, board, hasWon: false, currPlayer: "x" });
  });

  socket.on("disconnect", () => {
    const userID = socket.id;
    console.log(`${socket.userName} disconnected`);

    const userIndex = users.findIndex((el) => el.id === userID);
    if (userIndex > -1) {
      users.splice(userIndex, 1);
    }

    //clean up opponent on disconnect
    const opp = users.find((el) => el.opponent === userID);
    let gameIndex = -1;

    //send initialised data to former opponent
    if (opp) {
      gameIndex = boards.findIndex((g) => g.gameID === opp.gameID);
      opp.opponent = "";
      opp.gameID = "";
      io.to(opp.id).emit("INIT_RESPONSE", {
        opponentName: "",
        opponentID: "",
        board: initBoard(),
        winner: undefined,
        piece: "",
        currPlayer: "",
        gameID: "",
      });
    }
    if (gameIndex > -1) {
      boards.splice(gameIndex, 1);
    }
  });

  socket.on("MOVE", ({ movePos, moveIcon, to, gameID }) => {
    //to === them -> id
    //you === you -> opponent
    //find board
    const game = boards.find((el) => el.gameID === gameID);
    if (!game) {
      console.log("error bro idk");
    }

    const you = users.find((el) => el.opponent === to);
    if (!you) {
      console.log("you're not real");
    }

    if (game.hasWon) return;

    game.board[movePos] = moveIcon;

    // win check
    let won = winCheck(moveIcon, game.board);

    // broadcast board
    io.to([to, you.id]).emit("BOARD", { board: game.board });

    if (won) {
      io.to([to, you.id]).emit("END", { winner: moveIcon });
      game.hasWon = true;
      return;
    }

    //switch sides
    if (game.currPlayer === "x") {
      game.currPlayer = "o";
    } else if (game.currPlayer === "o") {
      game.currPlayer = "x";
    }

    io.to([to, you.id]).emit("CURR_PLAYER", { currPlayer: game.currPlayer });
  });
});

server.listen(4000, () => console.log("Server started on port 4000"));
