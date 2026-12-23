
class FavoriteService {
  constructor(userService, teamService) {
    this.userService = userService;
    this.teamService = teamService;
  }

  async getFavorites(login) {
    const ids = await this.userService.getFavorites(login);
    return ids.map((id) => this.teamService.getById(id));
  }

  async addFavorite(login, teamId) {
    const team = this.teamService.getById(teamId);
    if (!team) {
      return false;
    }
    await this.userService.addFavorite(login, teamId);
    return true;
  }

  async removeFavorite(login, teamId) {
    await this.userService.removeFavorite(login, teamId);
    return true;
  }
}

module.exports = FavoriteService;
