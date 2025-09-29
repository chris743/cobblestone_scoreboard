import React, { useEffect, useMemo, useState } from "react";
import {
  ThemeProvider,
  createTheme
} from "@mui/material/styles";
import {
  AppBar,
  Toolbar as MuiToolbar,
  Typography,
  Container,
  Box,
  Button,
  TextField,
  Grid,
  Card,
  CardContent,
  Avatar,
  Paper,
  CircularProgress,
  Alert,
  Stack,
  CssBaseline,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip
} from "@mui/material";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";


/**
* Cobblestone Sleeper League Scores (JavaScript + MUI)
* --------------------------------------------------------------
* A polished, brandable React component that connects to Sleeper's public API
* and displays weekly head-to-head scores for a given league, styled with
* Material UI (MUI v5).
*
* HOW TO USE
* 1) Install deps: npm i @mui/material @mui/icons-material @emotion/react @emotion/styled
* 2) Fill in CONFIG.leagueId with your Sleeper league ID.
* 3) Optionally set CONFIG.logoUrl, colors, and orgName to match your brand.
* 4) Render <CobblestoneSleeperScores /> in your app.
*
* Sleeper Endpoints (public):
* - GET /v1/state/nfl
* - GET /v1/league/{league_id}
* - GET /v1/league/{league_id}/users
* - GET /v1/league/{league_id}/rosters
* - GET /v1/league/{league_id}/matchups/{week}
*/


const CONFIG = {
  leagueId: "1261463785579741184", // <-- REQUIRED: your Sleeper league ID (e.g. "987654321098765432")
  orgName: "Cobblestone Fruit",
  logoUrl: "/logo.png", // Your custom PNG logo
};

export default function CobblestoneSleeperScores() {
  const [nflState, setNflState] = useState(null);
  const [selectedWeek, setSelectedWeek] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [league, setLeague] = useState(null);
  const [users, setUsers] = useState([]);
  const [rosters, setRosters] = useState([]);
  const [matchups, setMatchups] = useState([]);


  const leagueId = CONFIG.leagueId?.trim();


  const theme = useMemo(() =>
    createTheme({
      typography: {
        fontFamily: 'Roboto, sans-serif',
      },
      palette: {
        mode: 'light',
        background: {
          default: '#FDFBF8',
          paper: '#ffffff',
        },
        primary: {
          main: '#1E4B32',        // Deep green for primary elements
          contrastText: '#FFFFFF',
        },
        secondary: {
          main: '#DA762D',        // Orange for secondary elements
        },
        text: {
          primary: '#1E1E1E',     // Dark text
          secondary: '#4F4F4F',   // Muted text
        },
        divider: '#E0E0E0',       // Light separators
      },
      shape: { borderRadius: 8 },
      components: {
        MuiButton: {
          styleOverrides: {
            root: {
              borderRadius: 8,
              textTransform: 'none',
              fontWeight: 500,
            },
            containedPrimary: {
              backgroundColor: '#1E4B32',
              '&:hover': {
                backgroundColor: '#153a26',
              },
            },
            outlinedPrimary: {
              borderColor: '#1E4B32',
              color: '#1E4B32',
              '&:hover': {
                borderColor: '#153a26',
                color: '#153a26',
              },
            },
          },
        },
        MuiPaper: {
          styleOverrides: {
            root: {
              backgroundImage: 'none',
            },
          },
        },
        MuiCard: { 
          styleOverrides: { 
            root: { 
              border: `1px solid #E0E0E0`,
              backgroundColor: '#ffffff',
            } 
          } 
        },
      },
      typography: { fontSize: 14 },
    }),
    []);

  useEffect(() => {
    const init = async () => {
      setError(null);
      try {
        const stateRes = await fetch("https://api.sleeper.app/v1/state/nfl");
        if (!stateRes.ok) throw new Error("Failed to fetch NFL state");
        const stateJson = await stateRes.json();
        setNflState({ week: stateJson.week, season: String(stateJson.season) });
        if (stateJson.week) setSelectedWeek(stateJson.week);


        if (!leagueId) return;


        const [leagueRes, usersRes, rostersRes] = await Promise.all([
          fetch(`https://api.sleeper.app/v1/league/${leagueId}`),
          fetch(`https://api.sleeper.app/v1/league/${leagueId}/users`),
          fetch(`https://api.sleeper.app/v1/league/${leagueId}/rosters`),
        ]);
        if (!leagueRes.ok) throw new Error("Failed to fetch league");
        if (!usersRes.ok) throw new Error("Failed to fetch users");
        if (!rostersRes.ok) throw new Error("Failed to fetch rosters");


        const [leagueJson, usersJson, rostersJson] = await Promise.all([
          leagueRes.json(),
          usersRes.json(),
          rostersRes.json(),
        ]);
        setLeague(leagueJson);
        setUsers(usersJson);
        setRosters(rostersJson);
      } catch (e) {
        setError(e?.message ?? "Something went wrong initializing data");
      }
    };
    init();
  }, [leagueId]);

  useEffect(() => {
    const fetchMatchups = async () => {
      if (!leagueId || !selectedWeek) return;
      try {
        setLoading(true);
        setError(null);
        const muRes = await fetch(
          `https://api.sleeper.app/v1/league/${leagueId}/matchups/${selectedWeek}`
        );
        if (!muRes.ok) throw new Error("Failed to fetch matchups");
        const muJson = await muRes.json();
        setMatchups(muJson || []);
      } catch (e) {
        setError(e?.message ?? "Failed to load matchups");
      } finally {
        setLoading(false);
      }
    };
    fetchMatchups();
  }, [leagueId, selectedWeek]);


  const userById = useMemo(() => {
    const map = {};
    for (const u of users) map[u.user_id] = u;
    return map;
  }, [users]);


  const rosterById = useMemo(() => {
    const map = {};
    for (const r of rosters) map[r.roster_id] = r;
    return map;
  }, [rosters]);

  const ownerUserForRoster = (rosterId) => {
    const r = rosterById[rosterId];
    if (!r) return null;
    const ownerId = r.owner_id || (r.co_owners && r.co_owners[0]);
    return ownerId ? userById[ownerId] : null;
  };


  const paired = useMemo(() => {
    const groups = new Map();
    for (const m of matchups) {
      const key = m.matchup_id ?? -1;
      const arr = groups.get(key) || [];
      arr.push(m);
      groups.set(key, arr);
    }
    return Array.from(groups.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([id, arr]) => ({ id, teams: arr }));
  }, [matchups]);

  // Calculate standings from rosters
  const standings = useMemo(() => {
    if (!rosters.length) return [];
    
    return rosters
      .map(roster => {
        const owner = ownerUserForRoster(roster.roster_id);
        const wins = roster.settings?.wins || 0;
        const losses = roster.settings?.losses || 0;
        const ties = roster.settings?.ties || 0;
        const pointsFor = roster.settings?.fpts || 0;
        const pointsAgainst = roster.settings?.fpts_against || 0;
        
        return {
          rosterId: roster.roster_id,
          owner,
          wins,
          losses,
          ties,
          pointsFor: parseFloat(pointsFor).toFixed(2),
          pointsAgainst: parseFloat(pointsAgainst).toFixed(2),
          winPercentage: wins + losses + ties > 0 ? ((wins + ties * 0.5) / (wins + losses + ties)).toFixed(3) : '0.000'
        };
      })
      .sort((a, b) => {
        // Sort by win percentage first, then by points for
        const winPctA = parseFloat(a.winPercentage);
        const winPctB = parseFloat(b.winPercentage);
        if (winPctA !== winPctB) return winPctB - winPctA;
        return parseFloat(b.pointsFor) - parseFloat(a.pointsFor);
      });
  }, [rosters, ownerUserForRoster]);


  const maxWeek = 18;


  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
        <Header league={league} nflState={nflState} />
        <Container maxWidth="xl" sx={{ pb: 8 }}>
          <TopToolbar
            selectedWeek={selectedWeek}
            setSelectedWeek={setSelectedWeek}
            maxWeek={maxWeek}
          />

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
          )}

          {!leagueId && (
            <EmptyState>
              Add your <strong>leagueId</strong> in the <em>CONFIG</em> at the top of this file to begin.
            </EmptyState>
          )}

          {!!leagueId && loading && <LoadingRows />}

          {!!leagueId && !loading && (
            <>
              {/* Matchups Section - Top */}
              <Box sx={{ mt: 3 }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                  Week {selectedWeek} Matchups
                </Typography>
                {paired.length === 0 ? (
                  <EmptyState>No matchups found for week {selectedWeek}.</EmptyState>
                ) : (
                  <Grid container spacing={1}>
                    {paired.map(({ id, teams }) => (
                      <Grid item xs={12 / paired.length} key={id}>
                        <MatchupCard teams={teams} ownerUserForRoster={ownerUserForRoster} />
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Box>

              {/* Standings Section - Bottom */}
              <Box sx={{ mt: 4 }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                  League Standings
                </Typography>
                {standings.length > 0 ? (
                  <StandingsTable standings={standings} />
                ) : (
                  <EmptyState>No standings data available.</EmptyState>
                )}
              </Box>
            </>
          )}
        </Container>
      </Box>
    </ThemeProvider>
  );
}


function Header({ league, nflState }) {
  return (
    <AppBar position="static" color="primary" enableColorOnDark>
      <MuiToolbar>
        <Box>
          <Typography variant="h6" sx={{ lineHeight: 1 }}>
            {CONFIG.orgName} • Fantasy League Scores
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            {league?.name ? (
              <>
                {league.name}
                {nflState?.week ? ` • NFL Week ${nflState.week}` : ""}
              </>
            ) : (
              <>Connect a Sleeper league to get started</>
            )}
          </Typography>
        </Box>
      </MuiToolbar>
    </AppBar>
  );
}

function TopToolbar({ selectedWeek, setSelectedWeek, maxWeek }) {
  return (
    <Paper variant="outlined" sx={{ mt: 3, p: 2 }}>
      <Stack direction={{ xs: "column", sm: "row" }} alignItems="center" spacing={2} justifyContent="space-between">
        <Stack direction="row" spacing={1} alignItems="center">
          <CalendarMonthIcon fontSize="small" />
          <Typography variant="body2" sx={{ opacity: 0.8 }}>Week</Typography>
          <TextField
            size="small"
            type="number"
            inputProps={{ min: 1, max: maxWeek }}
            value={selectedWeek ?? ""}
            onChange={(e) => setSelectedWeek(Number(e.target.value) || 1)}
            sx={{ width: 90 }}
          />
        </Stack>
        <Stack direction="row" spacing={1}>
          <Button onClick={() => setSelectedWeek(Math.max(1, (selectedWeek || 1) - 1))} startIcon={<ChevronLeftIcon />}>
            Prev
          </Button>
          <Button onClick={() => setSelectedWeek(Math.min(maxWeek, (selectedWeek || 1) + 1))} endIcon={<ChevronRightIcon />}>
            Next
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
function MatchupCard({ teams, ownerUserForRoster }) {
  const isCompleted = teams.every((t) => typeof t.points === "number");
  
  // Sort teams alphabetically by owner name
  const sortedAlphabetically = [...teams].sort((a, b) => {
    const ownerA = ownerUserForRoster(a.roster_id);
    const ownerB = ownerUserForRoster(b.roster_id);
    const nameA = (ownerA && ownerA.metadata && ownerA.metadata.team_name) || ownerA?.display_name || "Unknown";
    const nameB = (ownerB && ownerB.metadata && ownerB.metadata.team_name) || ownerB?.display_name || "Unknown";
    return nameA.localeCompare(nameB);
  });

  // Find the winner (highest score)
  const winner = teams.reduce((prev, current) => {
    const prevPoints = prev.points ?? 0;
    const currentPoints = current.points ?? 0;
    return currentPoints > prevPoints ? current : prev;
  });

  return (
    <Card variant="outlined" sx={{ height: '100%', minWidth: 200 }}>
      <CardContent sx={{ p: 1.5 }}>
        <Stack spacing={1}>
          {sortedAlphabetically.map((team) => (
            <TeamRow
              key={team.roster_id}
              team={team}
              owner={ownerUserForRoster(team.roster_id)}
              highlight={isCompleted && team.roster_id === winner.roster_id}
            />
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}

function TeamRow({ team, owner, highlight }) {
  const displayName = (owner && owner.metadata && owner.metadata.team_name) || owner?.display_name || "Unknown";
  const avatar = owner?.avatar ? `https://sleepercdn.com/avatars/thumbs/${owner.avatar}` : undefined;


  return (
    <Paper variant="outlined" sx={{ p: 1, bgcolor: highlight ? "rgba(30,75,50,0.12)" : "transparent" }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Avatar src={avatar} alt={displayName} variant="rounded" sx={{ width: 28, height: 28 }} />
          <Box>
            <Typography variant="body2" sx={{ fontSize: '0.75rem', fontWeight: 500 }}>
              {displayName.length > 10 ? displayName.substring(0, 10) + '...' : displayName}
            </Typography>
          </Box>
        </Stack>
        <Box textAlign="right">
          <Typography variant="body1" sx={{ fontVariantNumeric: "tabular-nums", fontSize: '0.875rem', fontWeight: 'bold' }}>
            {typeof team.points === "number" ? team.points.toFixed(1) : "—"}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
}


function LoadingRows() {
  return (
    <Paper variant="outlined" sx={{ mt: 4, p: 6, textAlign: "center" }}>
      <Stack spacing={2} alignItems="center" justifyContent="center">
        <CircularProgress size={28} />
        <Typography variant="body2">Loading matchups…</Typography>
      </Stack>
    </Paper>
  );
}


function EmptyState({ children }) {
  return (
    <Paper variant="outlined" sx={{ mt: 4, p: 6, textAlign: "center" }}>
      <Typography variant="body2">{children}</Typography>
    </Paper>
  );
}

function StandingsTable({ standings }) {
  return (
    <Paper variant="outlined">
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold', px: 1 }}>#</TableCell>
              <TableCell sx={{ fontWeight: 'bold', px: 1 }}>Team</TableCell>
              <TableCell align="center" sx={{ fontWeight: 'bold', px: 1 }}>W-L</TableCell>
              <TableCell align="center" sx={{ fontWeight: 'bold', px: 1 }}>%</TableCell>
              <TableCell align="right" sx={{ fontWeight: 'bold', px: 1 }}>PF</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {standings.map((team, index) => {
              const displayName = (team.owner && team.owner.metadata && team.owner.metadata.team_name) || team.owner?.display_name || "Unknown";
              const avatar = team.owner?.avatar ? `https://sleepercdn.com/avatars/thumbs/${team.owner.avatar}` : undefined;
              const pointsDiff = (parseFloat(team.pointsFor) - parseFloat(team.pointsAgainst)).toFixed(2);
              
              return (
                <TableRow key={team.rosterId} hover>
                  <TableCell sx={{ px: 1 }}>
                    <Chip 
                      label={index + 1} 
                      size="small" 
                      color={index < 4 ? "primary" : "default"}
                      sx={{ fontWeight: 'bold', minWidth: 28, height: 24 }}
                    />
                  </TableCell>
                  <TableCell sx={{ px: 1 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Avatar src={avatar} alt={displayName} sx={{ width: 24, height: 24 }} />
                      <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.75rem' }}>
                        {displayName.length > 12 ? displayName.substring(0, 12) + '...' : displayName}
                      </Typography>
                    </Stack>
                  </TableCell>
                  <TableCell align="center" sx={{ px: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>
                      {team.wins}-{team.losses}
                    </Typography>
                  </TableCell>
                  <TableCell align="center" sx={{ px: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>
                      {team.winPercentage}
                    </Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ px: 1 }}>
                    <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", fontSize: '0.75rem' }}>
                      {team.pointsFor}
                    </Typography>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}