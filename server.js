
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.APISPORTS_KEY;
const API_URL = "https://v3.football.api-sports.io";

async function footballAPI(endpoint) {
  const response = await fetch(API_URL + endpoint, {
    headers: {
      "x-apisports-key": API_KEY
    }
  });

  const data = await response.json();

  if (!response.ok || (data.errors && Object.keys(data.errors).length)) {
    throw new Error(JSON.stringify(data.errors || data));
  }

  return data.response || [];
}

function riyadhDate(offset = 0) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const year = Number(parts.find(p => p.type === "year").value);
  const month = Number(parts.find(p => p.type === "month").value);
  const day = Number(parts.find(p => p.type === "day").value);

  const date = new Date(Date.UTC(year, month - 1, day + offset));

  return date.toISOString().slice(0, 10);
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");

  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname.startsWith("/api/") && !API_KEY &&
      url.pathname !== "/api/past") {
    res.writeHead(500);
    return res.end(JSON.stringify({
      error: "Football API key not configured"
    }));
  }

  if (url.pathname === "/api/live") {
    try {
      const matches = await footballAPI("/fixtures?live=all");

      res.writeHead(200);
      return res.end(JSON.stringify({
        response: matches
      }));
    } catch (error) {
      res.writeHead(502);
      return res.end(JSON.stringify({
        error: "Live matches unavailable"
      }));
    }
  }

  if (url.pathname === "/api/match-details") {
    const fixture = url.searchParams.get("fixture");

    if (!fixture || !/^\d+$/.test(fixture)) {
      res.writeHead(400);
      return res.end(JSON.stringify({
        error: "Valid fixture ID required"
      }));
    }

    try {
      const [events, statistics] = await Promise.all([
        footballAPI(`/fixtures/events?fixture=${fixture}`),
        footballAPI(`/fixtures/statistics?fixture=${fixture}`)
      ]);

      res.writeHead(200);
      return res.end(JSON.stringify({
        events,
        statistics
      }));
    } catch (error) {
      res.writeHead(502);
      return res.end(JSON.stringify({
        error: "Match details unavailable"
      }));
    }
  }

  if (url.pathname === "/api/fixtures") {
    try {
      const today = riyadhDate(0);
      const tomorrow = riyadhDate(1);

      const matches = await footballAPI(
        `/fixtures?from=${today}&to=${tomorrow}&timezone=Asia/Riyadh`
      );

      const allowedLeagues = [
        "39", "140", "78", "135", "61", "307", "2"
      ];

      const upcoming = matches.filter(match =>
        allowedLeagues.includes(String(match.league?.id)) &&
        ["NS", "TBD"].includes(match.fixture?.status?.short)
      );

      res.writeHead(200);
      return res.end(JSON.stringify({
        response: upcoming
      }));

    } catch (error) {
      console.error("Fixtures error:", error.message);

      res.writeHead(502);
      return res.end(JSON.stringify({
        error: "Fixtures unavailable",
        details: error.message
      }));
    }
  }

  if (url.pathname === "/api/past") {
    try {
      const response = await fetch(
        "https://www.thesportsdb.com/api/v1/json/123/eventspastleague.php?id=4328"
      );

      const data = await response.json();

      const events = (data.events || []).map(match => ({
        league: {
          name: match.strLeague || "Premier League"
        },
        teams: {
          home: {
            name: match.strHomeTeam || "Home",
            logo: match.strHomeTeamBadge || ""
          },
          away: {
            name: match.strAwayTeam || "Away",
            logo: match.strAwayTeamBadge || ""
          }
        },
        goals: {
          home: match.intHomeScore,
          away: match.intAwayScore
        },
        fixture: {
          status: {
            short: "FT"
          }
        }
      }));

      res.writeHead(200);
      return res.end(JSON.stringify({
        response: events
      }));
    } catch (error) {
      res.writeHead(502);
      return res.end(JSON.stringify({
        error: "Past matches unavailable"
      }));
    }
  }

  if (url.pathname === "/" || url.pathname === "/index.html") {
    const file = path.join(__dirname, "public", "index.html");

    fs.readFile(file, (error, content) => {
      if (error) {
        res.writeHead(404);
        return res.end("MATCH POINT homepage not found.");
      }

      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8"
      });

      res.end(content);
    });

    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({
    error: "Page not found"
  }));
});

server.listen(PORT, () => {
  console.log("MATCH POINT server running on port " + PORT);
});
