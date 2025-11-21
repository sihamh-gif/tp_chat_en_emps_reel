const express = require("express");
const server = express();
const PORT = process.env.PORT || 3000;
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");
const serveur = http.createServer(server);
const io = new Server(serveur);

// Express pour servir les fichiers statiques
server.use(express.static(path.join(__dirname, "public")));

server.get("/", (req, res) => {
  res.status(200).sendFile(path.join(__dirname, "public", "index.html"));
});

// Liste des utilisateurs connectés
let connectUser = {};

// Écoute connexion d'un client
io.on("connection", (socket) => {
  console.log("Un utilisateur connecté.");

  // Envoi du nouveau message (public)
  socket.on("chat message", (userMessage) => {
    // Ajouter l'utilisateur si nouveau
    if (!connectUser[socket.id]) {
      connectUser[socket.id] = userMessage.user;
    }

    // Envoyer aux autres que quelqu'un s'est connecté
    socket.broadcast.emit("chat message", { 
      user: connectUser[socket.id],
      message: "Un nouvel utilisateur s'est connecté.",
      connectUs: connectUser
    });

    // Envoyer le message à tous avec la liste des utilisateurs
    io.emit("chat message", { 
      ...userMessage, 
      id: socket.id, 
      connectUs: connectUser 
    });
  });

  // Message privé
  socket.on("privateMessage", ({ to, user, message }) => {
    io.to(to).emit("chat message", { 
      id: socket.id,
      user,
      message,
      private: true
    });
  });

  // Déconnexion
  socket.on("disconnect", () => {
    console.log("Un utilisateur s'est déconnecté.");
    delete connectUser[socket.id]; // supprimer de la liste
    socket.broadcast.emit("chat message", { 
      user: "serveur", 
      message: "Un utilisateur s'est déconnecté.", 
      connectUs: connectUser
    });
  });
});

// Démarrage du serveur
serveur.listen(PORT, () => {
  console.log(`Serveur démarré sur le port ${PORT}`);
  console.log(`Accédez à l'URL http://localhost:${PORT}`);
});
