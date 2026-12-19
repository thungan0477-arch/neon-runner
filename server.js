import express from "express";
import http from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import { randomBytes } from "crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
  pingInterval: 25000,
  pingTimeout: 20000
});
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_, res) => res.json({ ok: true, game: "NEON RUNNER" }));

// Room state is held in memory. For a large public launch, move this to Redis
// and add rate limits / authentication / persistence.
const rooms = new Map();
const cleanName = s => String(s || "Runner").replace(/[<>]/g, "").trim().slice(0, 18) || "Runner";
const roomCode = () => randomBytes(3).toString("hex").toUpperCase();

function snapshot(room) {
  return [...room.players.values()].map(p => ({
    id: p.id, name: p.name, lane: p.lane, distance: p.distance,
    score: p.score, coins: p.coins, alive: p.alive, ready: p.ready
  }));
}
function broadcast(room) {
  io.to(room.code).emit("room:update", {
    code: room.code, hostId: room.hostId, state: room.state,
    players: snapshot(room), startAt: room.startAt
  });
}
function createRoom(socket, name) {
  let code;
  do { code = roomCode(); } while (rooms.has(code));
  const room = { code, hostId: socket.id, state: "lobby", startAt: null, players: new Map() };
  rooms.set(code, room);
  joinRoom(socket, room, name);
}
function joinRoom(socket, room, name) {
  if (room.state !== "lobby") {
    socket.emit("room:error", "Cuộc đua đã bắt đầu. Hãy tạo hoặc tham gia phòng khác.");
    return;
  }
  room.players.set(socket.id, {
    id: socket.id, name: cleanName(name), lane: 1,
    distance: 0, score: 0, coins: 0, alive: true, ready: false,
    lastUpdate: Date.now()
  });
  socket.join(room.code);
  socket.data.roomCode = room.code;
  socket.emit("room:joined", { code: room.code, hostId: room.hostId });
  broadcast(room);
}
io.on("connection", socket => {
  socket.on("room:create", ({ name } = {}) => createRoom(socket, name));
  socket.on("room:join", ({ code, name } = {}) => {
    const room = rooms.get(String(code || "").toUpperCase().trim());
    if (!room) return socket.emit("room:error", "Không tìm thấy phòng. Kiểm tra lại mã phòng nhé.");
    joinRoom(socket, room, name);
  });
  socket.on("player:ready", ready => {
    const room = rooms.get(socket.data.roomCode);
    const p = room?.players.get(socket.id);
    if (!p || room.state !== "lobby") return;
    p.ready = !!ready; broadcast(room);
  });
  socket.on("race:start", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.state !== "lobby") return;
    room.state = "countdown";
    room.startAt = Date.now() + 4000;
    broadcast(room);
    setTimeout(() => {
      if (rooms.get(room.code) !== room || room.state !== "countdown") return;
      room.state = "racing";
      broadcast(room);
      io.to(room.code).emit("race:go", { startAt: room.startAt });
    }, 4000);
  });
  socket.on("player:state", data => {
    const room = rooms.get(socket.data.roomCode);
    const p = room?.players.get(socket.id);
    if (!p || room.state !== "racing") return;
    // Clamp client values to keep malformed packets from exploding the room.
    p.lane = Math.max(0, Math.min(2, Number(data?.lane) || 1));
    p.distance = Math.max(p.distance, Math.min(100000, Number(data?.distance) || 0));
    p.score = Math.max(0, Math.min(10000000, Number(data?.score) || 0));
    p.coins = Math.max(0, Math.min(100000, Number(data?.coins) || 0));
    p.alive = data?.alive !== false;
    p.lastUpdate = Date.now();
    socket.to(room.code).volatile.emit("players:state", snapshot(room));
    if (p.distance >= 1000) {
      room.state = "finished";
      broadcast(room);
      io.to(room.code).emit("race:finished", {
        winner: [...room.players.values()].sort((a,b) => b.distance-a.distance)[0]?.name
      });
    }
  });
  socket.on("disconnect", () => {
    const code = socket.data.roomCode, room = rooms.get(code);
    if (!room) return;
    room.players.delete(socket.id);
    if (!room.players.size) rooms.delete(code);
    else {
      if (room.hostId === socket.id) room.hostId = room.players.keys().next().value;
      broadcast(room);
    }
  });
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => console.log(`NEON RUNNER listening on ${PORT}`));
