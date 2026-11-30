// A small, original fixture. No records or usage logs from the internship database are shipped.
const fixture = [
  ["Growing a school garden", "Guide", "English", "Agriculture", "Teachers"],
  ["A field guide to soil", "Book", "English", "Agriculture", "Students"],
  ["Reading a weather map", "Guide", "French", "Science", "Students"],
  ["Water in the classroom", "Video", "English", "Science", "Teachers"],
  ["Seeds and seasons", "Book", "French", "Agriculture", "Students"],
  ["Listening to local stories", "Audio", "English", "Literacy", "Teachers"],
  ["Story circles", "Guide", "French", "Literacy", "Teachers"],
  ["The life of a seed", "Video", "English", "Science", "Students"],
];
export const legacyNames = ["Format", "Language", "Subject"];
const categories = [...legacyNames, "Audience"];
export const categorySQL =
  "SELECT DISTINCT type_name FROM metadata_type WHERE type_name IS NOT NULL ORDER BY type_name COLLATE NOCASE";
export const valuesSQL =
  "SELECT DISTINCT meta_name FROM metadata WHERE type_name = ?1 ORDER BY meta_name COLLATE NOCASE";

export class Catalog {
  constructor(SQL) {
    this.db = new SQL.Database();
    this.db.run(`PRAGMA foreign_keys=ON;
      CREATE TABLE metadata_type(type_name TEXT PRIMARY KEY COLLATE NOCASE);
      CREATE TABLE metadata(id INTEGER PRIMARY KEY, type_name TEXT REFERENCES metadata_type ON UPDATE CASCADE ON DELETE CASCADE, meta_name TEXT NOT NULL, UNIQUE(type_name,meta_name));
      CREATE TABLE content(id INTEGER PRIMARY KEY, title TEXT NOT NULL);
      CREATE TABLE content_metadata(content_id INTEGER REFERENCES content, metadata_id INTEGER REFERENCES metadata ON DELETE CASCADE, PRIMARY KEY(content_id,metadata_id));`);
    fixture.forEach(([title], i) =>
      this.db.run("INSERT INTO content VALUES (?,?)", [i + 1, title]),
    );
    for (const [i, name] of legacyNames.entries())
      this.save(null, name, [...new Set(fixture.map((row) => row[i + 1]))]);
  }
  rows(sql, params = []) {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      const rows = [];
      while (stmt.step()) rows.push(stmt.get());
      return rows;
    } finally {
      stmt.free();
    }
  }
  values(name) {
    return this.rows(valuesSQL, [name]).flat();
  }
  names() {
    return this.rows(categorySQL).flat();
  }
  save(previous, name, values) {
    name = name.trim();
    if (!name) throw Error("Enter a category name.");
    if (
      this.names().some(
        (n) => n !== previous && n.toLowerCase() === name.toLowerCase(),
      )
    )
      throw Error("A category with this name already exists.");
    const unique = [...new Set(values.map((s) => s.trim()).filter(Boolean))];
    const db = this.db;
    db.run("BEGIN");
    try {
      if (previous === null)
        db.run("INSERT INTO metadata_type VALUES (?)", [name]);
      else {
        db.run("UPDATE metadata_type SET type_name=? WHERE type_name=?", [
          name,
          previous,
        ]);
        // SQLite NOCASE treats a case-only rename as equal for the FK cascade.
        db.run(
          "UPDATE metadata SET type_name=? WHERE type_name=? COLLATE NOCASE",
          [name, previous],
        );
      }
      for (const value of this.values(name)) {
        if (!unique.includes(value))
          db.run("DELETE FROM metadata WHERE type_name=? AND meta_name=?", [
            name,
            value,
          ]);
      }
      const column = categories.indexOf(name) + 1;
      for (const value of unique) {
        db.run(
          "INSERT OR IGNORE INTO metadata(type_name,meta_name) VALUES (?,?)",
          [name, value],
        );
        if (column > 0) {
          fixture.forEach((row, i) => {
            if (row[column] === value)
              db.run(
                "INSERT OR IGNORE INTO content_metadata SELECT ?,id FROM metadata WHERE type_name=? AND meta_name=?",
                [i + 1, name, value],
              );
          });
        }
      }
      db.run("COMMIT");
    } catch (error) {
      db.run("ROLLBACK");
      throw error;
    }
  }
  remove(name) {
    this.db.run("DELETE FROM metadata_type WHERE type_name=?", [name]);
  }
  search(active) {
    const pairs = [...active].filter(([, value]) => value);
    const condition =
      "EXISTS(SELECT 1 FROM content_metadata cm JOIN metadata m ON m.id=cm.metadata_id WHERE cm.content_id=c.id AND m.type_name=? AND m.meta_name=?)";
    const where = pairs.length
      ? " WHERE " + pairs.map(() => condition).join(" AND ")
      : "";
    return this.rows(
      "SELECT c.title FROM content c" +
        where +
        " ORDER BY c.title COLLATE NOCASE",
      pairs.flat(),
    ).flat();
  }
  close() {
    this.db.close();
  }
}
