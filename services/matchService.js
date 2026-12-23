
class MatchService {
  constructor(teamService) {
    this.teamService = teamService;
    this.matches = [
      { id: 1, tour: 1, homeId: 1, awayId: 3, homeScore: 3, awayScore: 0 },
      { id: 2, tour: 1, homeId: 2, awayId: 4, homeScore: 2, awayScore: 2 },
      { id: 3, tour: 2, homeId: 1, awayId: 2, homeScore: 2, awayScore: 1 },
      { id: 4, tour: 2, homeId: 3, awayId: 4, homeScore: 1, awayScore: 0 },
    ];
  }

  getAll(teamName) {
    let result = this.matches.map((m) => this.toJson(m));
    if (teamName) {
      result = result.filter((m) => m.home === teamName || m.away === teamName);
    }
    return result;
  }

  toJson(match) {
    return {
      id: match.id,
      tour: match.tour,
      home: this.teamService.getName(match.homeId),
      away: this.teamService.getName(match.awayId),
      homeScore: match.homeScore,
      awayScore: match.awayScore,
    };
  }
}

module.exports = MatchService;
