// ===============================
// Galvex Bot - Discord Side
// Logs shop purchases + shows online players
// ===============================

const express = require("express");
const { Client, GatewayIntentBits } = require("discord.js");

// ===============================
// IDE ÍRD BE AZ ADATAIDAT
// ===============================

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const SHOP_CHANNEL_ID = process.env.SHOP_CHANNEL_ID;
const API_KEY = process.env.API_KEY;

if (!DISCORD_TOKEN || !SHOP_CHANNEL_ID || !API_KEY) {
  console.error("Missing env vars: DISCORD_TOKEN, SHOP_CHANNEL_ID, API_KEY");
  process.exit(1);
}


// ===============================

const PORT = 3000;

// ===== DISCORD CLIENT =====
const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

// ===== EXPRESS SERVER =====
const app = express();
app.use(express.json({ limit: "256kb" }));

let lastPlayerCount = 0;
let lastPresenceUpdate = 0;

// Bot státusz frissítése (ne spam)
function updatePresence(playerCount) {
  const now = Date.now();
  if (now - lastPresenceUpdate < 15000) return;
  lastPresenceUpdate = now;

  client.user.setPresence({
    activities: [{ name: `${playerCount} players online`, type: 0 }],
    status: "online",
  });
}

// Teszt URL
app.get("/", (req, res) => {
  res.send("Galvex Bot is running");
});

// ===============================
// ROBLOX -> DISCORD: PURCHASE LOG
// ===============================
app.post("/roblox/purchase", async (req, res) => {
  try {
    const data = req.body;

    if (data.apiKey !== API_KEY) {
      return res.status(401).send("Unauthorized");
    }

    const channel = await client.channels.fetch(SHOP_CHANNEL_ID);
    if (!channel) return res.status(500).send("Channel not found");

    const message =
      `🛒 **New Shop Purchase**\n` +
      `👤 Player: ${data.username}\n` +
      `📦 Item: ${data.itemName}\n` +
      `💰 Price: ${data.price} ${data.currency}\n` +
      `🏷️ Type: ${data.purchaseType}\n` +
      `⏰ Time: ${data.timestamp}`;

    await channel.send(message);
    res.send("OK");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error");
  }
});

// ===============================
// ROBLOX -> DISCORD: ACTIVE PLAYERS
// ===============================
app.post("/roblox/active", (req, res) => {
  const data = req.body;

  if (data.apiKey !== API_KEY) {
    return res.status(401).send("Unauthorized");
  }

  const count = Number(data.activeCount);
  if (isNaN(count)) return res.status(400).send("Bad count");

  if (count !== lastPlayerCount) {
    lastPlayerCount = count;
    updatePresence(count);
  }

  res.send("OK");
});

// ===== START BOT =====
client.once("ready", () => {
  console.log("✅ Galvex Bot logged in");
  client.user.setPresence({
    activities: [{ name: "Waiting for Roblox data...", type: 0 }],
    status: "online",
  });
});

client.login(DISCORD_TOKEN);

// ===== START SERVER =====
app.listen(PORT, () => {
  console.log("🌐 Server running on port 3000");
});
