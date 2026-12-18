import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { contentFrom, type Content } from "../content";
import styles from "./admin.module.css";

const sections = {
  about: "About", experiences: "Experience", projects: "Projects",
  skills: "Skills", services: "Services", contact: "Contact",
};
type Section = keyof Content;
type Row = Record<string, string | string[] | undefined>;
type RecordSet = Partial<Content> & { revision?: number };
const kinds: Partial<Record<Section, string[]>> = {
  about: ["Paragraph", "Heading", "Fact"],
  services: ["Package", "Maintenance", "Solution"],
  contact: ["Link", "Email", "CV"],
};

function title(item: Row) {
  return String(item.name || item.title || item.company || item.label || item.value);
}

export default function Editor({ checkAccess }: { checkAccess: () => void }) {
  const [data, setData] = useState<RecordSet | null>(null);
  const [section, setSection] = useState<Section>("about");
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    fetch("/admin/session?view=portfolio", { cache: "no-store", signal: request.signal })
      .then(async response => {
        if ([401, 403].includes(response.status)) return checkAccess();
        if (!response.ok) throw new Error();
        const saved = await response.json();
        if (!request.signal.aborted) setData(saved);
      }).catch(() => {
        if (!request.signal.aborted) setError("Could not load your website. Try again.");
      });
    return () => request.abort();
  }, [checkAccess, refresh]);

  const rows: Row[] = contentFrom(data ?? {})[section];
  function edit(index: number | null) {
    setEditing(index);
    setError("");
    setNote("");
  }

  async function publish(items: Row[], message: string) {
    if (!data || busy) return;
    const revision = data.revision ?? 0;
    setBusy(true);
    setError("");
    setNote("");
    try {
      const response = await fetch("/admin/session", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, items, revision }),
        signal: AbortSignal.timeout(30000),
      });
      if ([401, 403].includes(response.status)) return checkAccess();
      if (response.status === 409) return setError("Another edit was saved. Reload the editor before trying again.");
      if (response.status === 400) return setError("Check the section’s required fields, links and text lengths.");
      if (response.status === 413) return setError("This section is too large. Shorten the content and retry.");
      if (response.status !== 204) throw new Error();
      setData({ ...data, [section]: items, revision: revision + 1 });
      setEditing(null);
      setNote(message);
    } catch {
      setError("Could not confirm the save. Reload to check your website before retrying.");
    } finally {
      setBusy(false);
    }
  }

  function remove(index: number) {
    if (window.confirm(`Delete “${title(rows[index]).slice(0, 100)}” from ${sections[section]}? This will remove it from the website and cannot be undone.`)) {
      void publish(rows.filter((_, i) => i !== index), "Item deleted.");
    }
  }

  function move(index: number, offset: number) {
    const items = [...rows];
    items.splice(index + offset, 0, ...items.splice(index, 1));
    void publish(items, "Order updated.");
  }

  function save(row: Row) {
    if (editing === null) return;
    if (row.name && rows.some((other, i) => i !== editing &&
      String(other.name).toLowerCase() === String(row.name).toLowerCase())) {
      return setError("An item with this name already exists.");
    }
    const items = [...rows];
    items[editing] = row;
    void publish(items, "Changes published.");
  }

  return (
    <section className={styles.editor} aria-label="Website content">
      <div className={styles.toolbar}>
        <label>Section
          <select value={section} disabled={busy} onChange={event => {
            setSection(event.target.value as Section);
            edit(null);
          }}>
            {Object.entries(sections).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        {data && <button disabled={busy} onClick={() => edit(rows.length)}><Plus size={17} /> Add item</button>}
      </div>
      <p>Changes go live when saved. Use the arrows to change the display order within each group.</p>
      {section === "skills" && data && !data.skills && <p>Skills follow your experience until you first save this list.</p>}
      {section === "projects" && <p>Use a public HTTP or HTTPS link for a preview image, or an existing file in /projects/.</p>}
      {section === "contact" && <p>These are public contact links. Inbox notifications still go to admin accounts.</p>}
      {editing === null && error && <>
        <p role="alert">{error}</p>
        <button onClick={() => { setData(null); setError(""); setRefresh(refresh + 1); }}>Reload editor</button>
      </>}
      <p role="status">{busy ? "Saving…" : !data && !error ? "Loading…" : note}</p>
      {data && !rows.length && <p>No items yet. Add one to get started.</p>}
      {data && rows.map((item, index) => (
        <article key={index}>
          <div>
            <h3>{title(item)}</h3>
            <p>{[item.kind, item.role, item.period, item.price, item.label && item.value, item.description]
              .filter(Boolean).join(" · ")}</p>
          </div>
          <div>
            <button disabled={busy || !index} aria-label="Move up" onClick={() => move(index, -1)}><ArrowUp size={16} /></button>
            <button disabled={busy || index === rows.length - 1} aria-label="Move down" onClick={() => move(index, 1)}><ArrowDown size={16} /></button>
            <button disabled={busy} onClick={() => edit(index)}><Pencil size={16} /> Edit</button>
            <button className={styles.danger} disabled={busy} onClick={() => remove(index)}><Trash2 size={16} /> Delete</button>
          </div>
        </article>
      ))}
      {editing !== null && <ItemForm section={section} item={rows[editing]} save={save}
        cancel={() => edit(null)} busy={busy} error={error} />}
    </section>
  );
}

function ItemForm({ section, item, save, cancel, busy, error }: {
  section: Section; item?: Row; save: (item: Row) => void;
  cancel: () => void; busy: boolean; error: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const options = kinds[section];
  const [kind, setKind] = useState(String(item?.kind ?? options?.[0] ?? ""));
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const row: Row = {};
    for (const [key, field] of new FormData(event.currentTarget)) {
      const value = String(field).trim();
      row[key] = key === "tech" || key === "features"
        ? [...new Set(value.split("\n").map(line => line.trim()).filter(Boolean))]
        : value;
    }
    if (section === "services") row.icon = item?.icon || (kind === "Maintenance" ? "Gauge" : "Blocks");
    save(row);
  }

  function field(name: string, label: string, type = "text", optional = false) {
    const value = item?.[name] ?? "";
    const multiline = type === "area" || type === "list";
    const props = {
      name, required: !optional, defaultValue: Array.isArray(value) ? value.join("\n") : value,
      maxLength: type === "list" ? 14460 : multiline ? 4000 : type === "url" || name === "image" ? 2048 : type === "email" ? 254 : 120,
    };
    return <label key={name}>{label}{optional && " (optional)"}
      {multiline ? <textarea rows={4} {...props} /> : <input {...props} type={type} pattern={type === "text" ? ".*\\S.*" : undefined} />}
    </label>;
  }

  return (
    <dialog ref={dialog} aria-labelledby="item-title" onCancel={event => {
      event.preventDefault();
      if (!busy) cancel();
    }}>
      <form onSubmit={submit}>
        <h3 id="item-title">{item ? "Edit" : "Add"} · {sections[section]}</h3>
        <fieldset disabled={busy}>
          {options && <label>Type
            <select name="kind" value={kind} onChange={event => setKind(event.target.value)}>
              {options.map(option => <option key={option}>{option}</option>)}
            </select>
          </label>}
          {section === "about" && <>
            {kind === "Fact" && field("label", "Fact label")}
            {field("value", kind === "Fact" ? "Fact value" : kind, "area")}
          </>}
          {section === "experiences" && <>
            {field("company", "Company")}{field("role", "Role")}{field("period", "Period")}
          </>}
          {section === "projects" && <>
            {field("title", "Project title")}{field("link", "Project URL", "url")}
            {field("image", "Image URL or /projects/ filename", "text", true)}
          </>}
          {(section === "projects" || section === "experiences") && <>
            {field("description", "Description", "area")}
            {field("tech", "Technologies, one per line", "list", true)}
          </>}
          {section === "skills" && field("name", "Skill")}
          {section === "services" && <>
            {field("name", "Name")}
            {kind !== "Solution" && <>
              {field("price", "Price as displayed")}
              {field("summary", "Summary", "area", true)}
              {field("features", "Features, one per line", "list")}
            </>}
          </>}
          {section === "contact" && <>
            {field("label", "Display label")}
            {kind === "Email" ? field("value", "Email address", "email") : field("value", "URL", "url")}
          </>}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" disabled={busy} onClick={cancel}>Cancel</button>
          <button disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
        </footer>
      </form>
    </dialog>
  );
}
