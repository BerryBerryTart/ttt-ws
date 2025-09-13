import { io } from "https://cdn.socket.io/4.8.1/socket.io.esm.min.js";

(() => {
  console.log("READY");
  const socket = io("ws://localhost:4000");
  socket.on("connect", () => {
    console.log("WebSocket connected");
    socket.on("USER_COUNT", (userCount) => console.log(userCount));
  });
})();
