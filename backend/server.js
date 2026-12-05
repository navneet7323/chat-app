const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const dns = require("dns");
const jwt = require("jsonwebtoken");

dns.setServers(["1.1.1.1", "8.8.8.8"]);

dotenv.config();

connectDB();

const app = express();

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://127.0.0.1:5500",
    methods: ["GET", "POST"],
  },
});

app.set("io", io);

/*
  SOCKET.IO AUTHENTICATION

  The frontend sends:
  socket = io("http://localhost:5000", {
    auth: {
      token: JWT_TOKEN
    }
  });
*/

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication token required"));
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    socket.user = decoded;

    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});


io.on("connection", (socket) => {
  console.log(
    "User connected:",
    socket.id,
    "User ID:",
    socket.user.userId
  );

  /*
    JOIN CONVERSATION ROOM
  */

  socket.on("joinRoom", (conversationId) => {
    if (!conversationId) {
      return;
    }

    socket.join(conversationId);

    console.log(
      `User ${socket.user.userId} joined room ${conversationId}`
    );

    socket.emit("roomJoined", {
      conversationId,
      message: "Joined conversation room",
    });
  });


  /*
    LEAVE CONVERSATION ROOM
  */

  socket.on("leaveRoom", (conversationId) => {
    if (!conversationId) {
      return;
    }

    socket.leave(conversationId);

    console.log(
      `User ${socket.user.userId} left room ${conversationId}`
    );
  });


  /*
    REAL-TIME MESSAGE

    The frontend first saves the message
    through POST /api/messages.

    Then it sends the saved message here.

    Socket.IO sends it only to users
    inside that conversation room.
  */

  socket.on("sendMessage", (message) => {
    if (!message || !message.conversationId) {
      return;
    }

    io.to(message.conversationId).emit(
      "message",
      message
    );
  });


  socket.on("disconnect", () => {
    console.log(
      "User disconnected:",
      socket.id
    );
  });
});


// Middleware
app.use(express.json());


// Serve frontend
app.use(express.static("../frontend"));

app.use(
  cors({
    origin: "http://127.0.0.1:5500",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
// API routes
app.use(
  "/api/auth",
  require("./routes/authRoutes")
);

app.use(
  "/api/conversations",
  require("./routes/conversationRoutes")
);

app.use(
  "/api/messages",
  require("./routes/messageRoutes")
);


// Root route
app.get("/", (req, res) => {
  res.send("Group Chat Backend is working!");
});


// Start server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(
    `Server is running on http://localhost:${PORT}`
  );
});