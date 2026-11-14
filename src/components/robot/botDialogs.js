const GREETINGS = [
  "Hey Boss! Welcome back to AssetSphere!",
  "Good morning! Ready to manage some assets?",
  "All systems looking good and calibrated!",
  "Looks like a busy day across Dixon plants!",
  "Hey! Don't forget to check pending maintenance.",
  "Everything under control. Nice work, Boss!",
  "Boss, your enterprise dashboard is waiting for you!",
  "Asset telemetry is synchronized and optimal!",
  "Standing by to assist with inventory oversight!"
];
const TECH_JOKES = [
  {
    setup: "Why do programmers prefer dark mode?",
    punchline: "Because light attracts bugs!"
  },
  {
    setup: "A SQL query walks into a bar, walks up to two tables and asks...",
    punchline: "'Can I join you?'"
  },
  {
    setup: "Why did the computer keep freezing?",
    punchline: "Because someone left its Windows open!"
  },
  {
    setup: "There are 10 types of people in the world...",
    punchline: "Those who understand binary, and those who don't."
  },
  {
    setup: "Why did the network switch break up with the router?",
    punchline: "There were too many packet drops in their relationship."
  },
  {
    setup: "What is an IT manager's favorite tea?",
    punchline: "Proper-tea (especially when all assets are accounted for!)."
  },
  {
    setup: "Why do hardware engineers hate nature?",
    punchline: "Too many real bugs and no ctrl+Z for snapped capacitors."
  },
  {
    setup: "How many IT administrators does it take to change a lightbulb?",
    punchline: "None. That's a facilities problem. Please open a ticket."
  },
  {
    setup: "Why was the database administrator sad?",
    punchline: "Because their relations were non-normalized."
  },
  {
    setup: "What do you call an SSD that loves to travel?",
    punchline: "A portable NVMe on an enterprise tour!"
  },
  {
    setup: "Why did the asset tag get promoted?",
    punchline: "Because its tracking record was spotless!"
  },
  {
    setup: "Why do computers never get lost?",
    punchline: "Because they always follow their IP address!"
  }
];
const FUN_REACTIONS = [
  "Beep boop! You're the best IT leader in the division!",
  "Running smile.exe at 100% CPU capacity! \u2728",
  "Dixon Technologies hardware runs 12% faster when you smile!",
  "Sensors detect high levels of leadership excellence!",
  "Chennai Plant is humming smoothly today!",
  "I checked every serial number in Chennai!"
];
function getDailyBriefing(stats, userName) {
  const parts = [];
  if (stats.pendingMaintenance > 0) {
    parts.push(`${stats.pendingMaintenance} maintenance tickets pending`);
  }
  if (stats.expiringLicenses > 0) {
    parts.push(`${stats.expiringLicenses} software licenses expiring soon`);
  }
  if (parts.length === 0) {
    return `Good day, ${userName}! All systems are green and calibrated. No bottlenecks detected!`;
  }
  return `Welcome, ${userName}! Here is today's operational pulse: ${parts.join(", ")}. Let's keep Dixon Technologies running at peak!`;
}
export {
  FUN_REACTIONS,
  GREETINGS,
  TECH_JOKES,
  getDailyBriefing
};
