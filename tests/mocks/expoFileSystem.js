/**
 * expo-file-system (API objet SDK 57) simulé en mémoire pour Jest.
 * `__fichiers` : chemin → contenu (string), `__dossiers` : ensemble de chemins.
 */
const fichiers = new Map();
const dossiers = new Set();
const telechargements = [];

function joindre(parties) {
  return parties
    .map((p) => (typeof p === 'string' ? p : p.uri))
    .join('/')
    .replace(/\/+/g, '/')
    .replace('file:/', 'file:///');
}

class File {
  constructor(...parties) {
    this.uri = joindre(parties);
    this.name = this.uri.split('/').pop();
  }
  get exists() {
    return fichiers.has(this.uri);
  }
  write(contenu) {
    fichiers.set(this.uri, typeof contenu === 'string' ? contenu : String.fromCharCode(...contenu));
  }
  textSync() {
    if (!fichiers.has(this.uri)) throw new Error('absent');
    return fichiers.get(this.uri);
  }
  async text() {
    return this.textSync();
  }
  delete() {
    fichiers.delete(this.uri);
  }
  static async downloadFileAsync(url, destination, options) {
    telechargements.push({ url, uri: destination.uri, options });
    const contenu = module.exports.__contenuDistant(url);
    if (contenu instanceof Error) throw contenu;
    fichiers.set(destination.uri, contenu);
    return destination;
  }
}

class Directory {
  constructor(...parties) {
    this.uri = joindre(parties);
    this.name = this.uri.split('/').pop();
  }
  get exists() {
    return dossiers.has(this.uri);
  }
  create() {
    // intermediates : les dossiers parents sous file:/// existent aussi.
    const parties = this.uri.slice('file:///'.length).split('/');
    for (let i = 1; i <= parties.length; i++) dossiers.add(`file:///${parties.slice(0, i).join('/')}`);
  }
  delete() {
    for (const d of [...dossiers]) if (d === this.uri || d.startsWith(`${this.uri}/`)) dossiers.delete(d);
    for (const f of [...fichiers.keys()]) if (f.startsWith(`${this.uri}/`)) fichiers.delete(f);
  }
  list() {
    const prefixe = `${this.uri}/`;
    const enfants = new Map();
    for (const d of dossiers) {
      if (d.startsWith(prefixe) && !d.slice(prefixe.length).includes('/')) enfants.set(d, new Directory(d));
    }
    for (const f of fichiers.keys()) {
      if (f.startsWith(prefixe) && !f.slice(prefixe.length).includes('/')) enfants.set(f, new File(f));
    }
    return [...enfants.values()];
  }
}

module.exports = {
  File,
  Directory,
  Paths: { document: new Directory('file:///docs'), cache: new Directory('file:///cache') },
  __fichiers: fichiers,
  __dossiers: dossiers,
  __telechargements: telechargements,
  /** Contenu renvoyé par downloadFileAsync (remplaçable par test). */
  __contenuDistant: (url) => `CHIFFRE:${url}`,
  __reinitialiser() {
    fichiers.clear();
    dossiers.clear();
    telechargements.length = 0;
    module.exports.__contenuDistant = (url) => `CHIFFRE:${url}`;
  },
};
