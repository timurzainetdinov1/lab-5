
class TeamService {
  constructor() {
    this.teams = [
      { id: 1, name: 'Рубин' },
      { id: 2, name: 'КФУ' },
      { id: 3, name: 'КНИТУ' },
      { id: 4, name: 'КАИ' },
    ];
  }

  getAll() {
    return this.teams;
  }

  getById(id) {
    return this.teams.find((t) => t.id === id);
  }

  getName(id) {
    const team = this.getById(id);
    return team ? team.name : null;
  }
}

module.exports = TeamService;
