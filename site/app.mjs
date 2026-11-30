import { Catalog, legacyNames } from "./catalog.mjs";
import { drawSchematic } from "./schematic.mjs";

const $ = (id) => document.getElementById(id);
const active = new Map();
let catalog,
  SQL,
  editing = null,
  mode = "dynamic",
  controls = [],
  lastChange = "";
function element(tag, txt, cls) {
  const el = document.createElement(tag);
  if (txt !== undefined) el.textContent = txt;
  if (cls) el.className = cls;
  return el;
}
function results() {
  const titles = catalog.search(active);
  $("result-count").textContent = titles.length + " of 8 sample records";
  $("results").replaceChildren(
    ...(titles.length
      ? titles
      : ["No sample records carry this combination of values."]
    ).map((t) => element("li", t)),
  );
}
function render() {
  for (const control of controls) control.destroy();
  controls = [];
  const names = catalog.names();
  const visible = mode === "dynamic" ? names : legacyNames;
  for (const [key, value] of active)
    if (!visible.includes(key) || !catalog.values(key).includes(value))
      active.delete(key);
  $("rows").replaceChildren(
    ...names.map((name) => {
      const tr = element("tr");
      const edit = element("button", undefined, "edit");
      edit.type = "button";
      edit.setAttribute("aria-label", "Edit " + name);
      edit.innerHTML =
        '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 10 7.6-7.6 3 3L6 13l-4 1zM9 4l3 3"/></svg> Edit';
      edit.onclick = () => openEditor(name);
      const last = element("td");
      last.append(edit);
      tr.append(
        element("td", name),
        element("td", String(catalog.values(name).length).padStart(2, "0")),
        last,
      );
      return tr;
    }),
  );
  if (!names.length) {
    const cell = element(
      "td",
      "Catalog is empty. Add a category to generate a filter.",
    );
    cell.colSpan = 3;
    const tr = element("tr");
    tr.append(cell);
    $("rows").append(tr);
  }
  $("filters").replaceChildren();
  visible.forEach((name, i) => {
    const box = element("div", undefined, "filter"),
      label = element("label", name),
      select = element("select");
    select.id = "facet-" + i;
    label.htmlFor = select.id;
    const values = catalog.values(name);
    select.add(new Option("All values", ""));
    values.forEach((v) => select.add(new Option(v, v)));
    select.value = active.get(name) || "";
    box.append(label, select);
    $("filters").append(box);
    const widget = new TomSelect(select, {
      allowEmptyOption: true,
      placeholder: "All values",
      maxOptions: null,
      create: false,
      onChange(value) {
        if (value) active.set(name, value);
        else active.delete(name);
        results();
      },
    });
    select.setAttribute("aria-hidden", "true");
    controls.push(widget);
  });
  if (!visible.length)
    $("filters").append(
      element(
        "p",
        "The form has no filters. Add a catalog category to create one.",
        "empty",
      ),
    );
  $("filter-count").textContent =
    visible.length + " " + (visible.length === 1 ? "filter" : "filters");
  for (const id of ["dynamic", "legacy"])
    $(id).setAttribute("aria-pressed", String(id === mode));
  const missing = names.filter((n) => !legacyNames.includes(n)).length;
  const stale = legacyNames.filter((n) => !names.includes(n)).length;
  const stats =
    missing || stale
      ? "Hard-coded form: " + missing + " missing, " + stale + " obsolete."
      : "Both forms match the current category list.";
  $("readout").classList.toggle("changed", Boolean(missing || stale));
  $("readout").textContent =
    (lastChange ? lastChange + " " : "") +
    stats +
    " Metadata-driven form: " +
    names.length +
    "/" +
    names.length +
    " categories in sync.";
  results();
}
function openEditor(name) {
  editing = name;
  $("category-form").reset();
  $("name").setCustomValidity("");
  $("form-error").textContent = "";
  $("name").value =
    name ?? (catalog.names().includes("Audience") ? "" : "Audience");
  $("values").value =
    name !== null
      ? catalog.values(name).join("\n")
      : $("name").value === "Audience"
        ? "Students\nTeachers"
        : "";
  $("dialog-title").textContent =
    name === null ? "Add category" : "Edit category";
  $("save").textContent = name === null ? "Add category" : "Save changes";
  $("remove").hidden = name === null;
  $("editor").showModal();
  $("name").focus();
  $("name").select();
}
function finishEdit(focusName) {
  $("editor").close();
  render();
  const target = [...$("rows").querySelectorAll("button")].find(
    (b) => b.getAttribute("aria-label") === "Edit " + focusName,
  );
  (target || $("add")).focus();
}
function reset() {
  const next = new Catalog(SQL);
  catalog?.close();
  catalog = next;
  active.clear();
  mode = "dynamic";
  lastChange = "";
  render();
}
function wire() {
  $("add").onclick = () => openEditor(null);
  $("reset").onclick = reset;
  $("close").onclick = () => $("editor").close();
  $("category-form").onsubmit = (event) => {
    event.preventDefault();
    const name = $("name").value.trim();
    try {
      catalog.save(editing, name, $("values").value.split(/\r?\n/));
    } catch (error) {
      $("form-error").textContent = error.message;
      return;
    }
    if (editing !== null && editing !== name && active.has(editing)) {
      active.set(name, active.get(editing));
      active.delete(editing);
    }
    lastChange =
      (editing === null
        ? "Added " + name
        : editing === name
          ? "Updated " + name
          : "Renamed " + editing + " to " + name) + ".";
    finishEdit(name);
  };
  $("remove").onclick = () => {
    catalog.remove(editing);
    lastChange = "Removed " + editing + ".";
    finishEdit(null);
  };
  for (const id of ["dynamic", "legacy"])
    $(id).onclick = () => {
      if (mode !== id) {
        mode = id;
        render();
      }
    };
  $("add").disabled = false;
  $("reset").disabled = false;
}
function openHash() {
  const id = location.hash.slice(1);
  if (id.startsWith("c-")) {
    const item = $(id);
    if (item) item.open = true;
  }
}
async function start() {
  openHash();
  window.addEventListener("hashchange", openHash);
  drawSchematic();
  try {
    const embedded = $("sqlite-binary");
    const options = embedded
      ? {
          wasmBinary: Uint8Array.from(atob(embedded.textContent), (c) =>
            c.charCodeAt(0),
          ),
        }
      : {
          locateFile: (name) =>
            new URL("./vendor/" + name, import.meta.url).href,
        };
    SQL = await initSqlJs(options);
    reset();
    wire();
    $("engine").textContent = "SQLite online";
    $("engine").classList.add("ready");
  } catch (error) {
    $("engine").textContent = "Engine unavailable";
    $("readout").textContent =
      "SQLite could not start. Open this project through its HTTP server or GitHub Pages and reload.";
    console.error(error);
  }
}
// Classic deferred vendor scripts finish before DOMContentLoaded.
if (document.readyState === "complete") start();
else window.addEventListener("DOMContentLoaded", start, { once: true });
