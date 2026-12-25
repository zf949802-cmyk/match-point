
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.APISPORTS_KEY;

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");

  if (req.url === "/api/live") {
    res.setHeader("Content-Type", "application/json");

    if (!API_KEY) {
      res.writeHead(500);
      return res.end(JSON.stringify({
        error: "Football API key not configured"
      }));
    }

    try {
      const response = await fetch(
        "https://v3.football.api-sports.io/fixtures?live=all",
        {
          headers: {
            "x-apisports-key": API_KEY
          }
        }
      );

      const data = await response.json();

      res.writeHead(response.ok ? 200 : response.status);
      return res.end(JSON.stringify(data));

    } catch (error) {
      res.writeHead(502);
      return res.end(JSON.stringify({
        error: "Live matches unavailable"
      }));
    }
  }

  if (req.url === "/api/fixtures") {
    res.setHeader("Content-Type", "application/json");

    if (!API_KEY) {
      res.writeHead(500);
      return res.end(JSON.stringify({
        error: "Football API key not configured"
      }));
    }

    try {
      const response = await fetch(
        "https://v3.football.api-sports.io/fixtures?next=20",
        {
          headers: {
            "x-apisports-key": API_KEY
          }
        }
      );

      const data = await response.json();

      res.writeHead(response.ok ? 200 : response.status);
      return res.end(JSON.stringify(data));

    } catch (error) {
      res.writeHead(502);
      return res.end(JSON.stringify({
        error: "Fixtures unavailable"
      }));
    }
  }

  if (req.url === "/api/past") {
    res.setHeader("Content-Type", "application/json");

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

  if (req.url === "/" || req.url === "/index.html") {
    const file = path.join(
      __dirname,
      "public",
      "index.html"
    );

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

  res.writeHead(404, {
    "Content-Type": "text/plain"
  });

  res.end("Page not found");
});

server.listen(PORT, () => {
  console.log("MATCH POINT server running on port " + PORT);
});
