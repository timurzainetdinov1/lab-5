class TableService {
  constructor(teamService, matchService) {
    this.teamService = teamService;
    this.matchService = matchService;
  }

  getTable() {

    const table = this.teamService.getAll().map((team) => ({
      teamId: team.id,
      team: team.name,
      games: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
    }));

    const byId = new Map(table.map((row) => [row.teamId, row]));

    for (const match of this.matchService.matches) {
      const home = byId.get(match.homeId);
      const away = byId.get(match.awayId);
      home.games += 1;
      away.games += 1;
      home.goalsFor += match.homeScore;
      home.goalsAgainst += match.awayScore;
      away.goalsFor += match.awayScore;
      away.goalsAgainst += match.homeScore;

      if (match.homeScore > match.awayScore) {
        home.wins += 1;
        home.points += 3;
        away.losses += 1;
      } else if (match.homeScore < match.awayScore) {
        away.wins += 1;
        away.points += 3;
        home.losses += 1;
      } else {
        home.draws += 1;
        away.draws += 1;
        home.points += 1;
        away.points += 1;
      }
    }

    table.sort((a, b) =>
      b.points - a.points ||
      (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor
    );

    return table.map((row, index) => ({ place: index + 1, ...row }));
  }
}

module.exports = TableService;
