
class Container {
  constructor() {
    this.registrations = {}; 
    this.instances = {};     
  }


  register(name, ServiceClass, deps = []) {
    this.registrations[name] = { ServiceClass, deps };
  }

  get(name) {
    if (this.instances[name]) {
      return this.instances[name];
    }

    const reg = this.registrations[name];
    if (!reg) {
      throw new Error('Сервис не зарегистрирован: ' + name);
    }

    const deps = reg.deps.map((depName) => this.get(depName));
    this.instances[name] = new reg.ServiceClass(...deps);
    return this.instances[name];
  }
}

module.exports = Container;
