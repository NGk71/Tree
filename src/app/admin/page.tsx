"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, Save, Trash2 } from "lucide-react";

type Person = {
  id: string;
  givenName: string;
  displayName: string;
  generation: number;
  generationLabel: string;
  sequenceInGeneration: number | null;
  courtesyName: string | null;
  artName: string | null;
  residence: string | null;
  burialPlace: string | null;
  rawEntry: string;
};

type Relationship = {
  id: string;
  fromPersonId: string;
  toPersonId: string;
  relationshipType: string;
  fromPerson: Person;
  toPerson: Person;
};

const emptyPerson = {
  givenName: "",
  displayName: "",
  generation: 16,
  generationLabel: "十六世",
  sequenceInGeneration: "",
  courtesyName: "",
  artName: "",
  residence: "",
  burialPlace: "",
  rawEntry: ""
};

export default function AdminPage() {
  const [tab, setTab] = useState<"people" | "relations">("people");
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [personForm, setPersonForm] = useState<Record<string, string | number>>(emptyPerson);
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [relationForm, setRelationForm] = useState({ fromPersonId: "", toPersonId: "", relationshipType: "biological_parent" });

  async function load() {
    const [peopleRes, relRes] = await Promise.all([
      fetch(`/api/people?q=${encodeURIComponent(query)}`),
      fetch("/api/relationships")
    ]);
    setPeople((await peopleRes.json()).people ?? []);
    setRelationships((await relRes.json()).relationships ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const personOptions = useMemo(() => people.slice(0, 200), [people]);

  async function savePerson(event: FormEvent) {
    event.preventDefault();
    const method = editingPersonId ? "PATCH" : "POST";
    const url = editingPersonId ? `/api/people/${editingPersonId}` : "/api/people";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(personForm) });
    setEditingPersonId(null);
    setPersonForm(emptyPerson);
    await load();
  }

  async function deletePerson(id: string) {
    await fetch(`/api/people/${id}`, { method: "DELETE" });
    await load();
  }

  async function saveRelationship(event: FormEvent) {
    event.preventDefault();
    await fetch("/api/relationships", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(relationForm) });
    await load();
  }

  async function deleteRelationship(id: string) {
    await fetch(`/api/relationships/${id}`, { method: "DELETE" });
    await load();
  }

  function editPerson(person: Person) {
    setEditingPersonId(person.id);
    setPersonForm({
      givenName: person.givenName,
      displayName: person.displayName,
      generation: person.generation,
      generationLabel: person.generationLabel,
      sequenceInGeneration: person.sequenceInGeneration ?? "",
      courtesyName: person.courtesyName ?? "",
      artName: person.artName ?? "",
      residence: person.residence ?? "",
      burialPlace: person.burialPlace ?? "",
      rawEntry: person.rawEntry
    });
  }

  return (
    <main className="page">
      <section className="page-title">
        <div>
          <h1>后台维护</h1>
          <p>这里可以增删改查人物和关系。删除人物采用软删除，避免误断整棵家谱树。</p>
        </div>
        <button className="button secondary" onClick={load}>
          <RefreshCw size={16} /> 刷新
        </button>
      </section>

      <div className="toolbar panel">
        {(["people", "relations"] as const).map((item) => (
          <button key={item} className={`button ${tab === item ? "" : "secondary"}`} onClick={() => setTab(item)}>
            {item === "people" ? "人物" : "关系"}
          </button>
        ))}
        <input className="input" placeholder="搜索姓名、字、号、原文" value={query} onChange={(event) => setQuery(event.target.value)} />
        <button className="button secondary" onClick={load}>
          搜索
        </button>
      </div>

      {tab === "people" ? (
        <section className="admin-layout" style={{ marginTop: 16 }}>
          <div className="panel list">
            {people.map((person) => (
              <div className="list-item" key={person.id}>
                <div>
                  <strong>{person.displayName}</strong>
                  <p>
                    第 {person.generation} 世 {person.courtesyName ? ` · 字 ${person.courtesyName}` : ""}
                  </p>
                </div>
                <div>
                  <button className="button secondary" onClick={() => editPerson(person)}>
                    编辑
                  </button>{" "}
                  <button className="button danger" onClick={() => deletePerson(person.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <form className="panel detail-section form-grid" onSubmit={savePerson}>
            <h2>{editingPersonId ? "编辑人物" : "新增人物"}</h2>
            <input className="input" placeholder="名" value={String(personForm.givenName)} onChange={(e) => setPersonForm({ ...personForm, givenName: e.target.value })} required />
            <input className="input" placeholder="显示名" value={String(personForm.displayName)} onChange={(e) => setPersonForm({ ...personForm, displayName: e.target.value })} />
            <input className="input" placeholder="世代数字" type="number" value={String(personForm.generation)} onChange={(e) => setPersonForm({ ...personForm, generation: e.target.value })} required />
            <input className="input" placeholder="世代标签" value={String(personForm.generationLabel)} onChange={(e) => setPersonForm({ ...personForm, generationLabel: e.target.value })} />
            <input className="input" placeholder="字" value={String(personForm.courtesyName)} onChange={(e) => setPersonForm({ ...personForm, courtesyName: e.target.value })} />
            <input className="input" placeholder="号" value={String(personForm.artName)} onChange={(e) => setPersonForm({ ...personForm, artName: e.target.value })} />
            <input className="input" placeholder="居住地原文" value={String(personForm.residence)} onChange={(e) => setPersonForm({ ...personForm, residence: e.target.value })} />
            <textarea className="textarea" placeholder="原文" value={String(personForm.rawEntry)} onChange={(e) => setPersonForm({ ...personForm, rawEntry: e.target.value })} />
            <button className="button">
              <Save size={16} /> 保存人物
            </button>
          </form>
        </section>
      ) : null}

      {tab === "relations" ? (
        <section className="admin-layout" style={{ marginTop: 16 }}>
          <div className="panel list">
            {relationships.map((rel) => (
              <div className="list-item" key={rel.id}>
                <div>
                  <strong>
                    {rel.fromPerson.displayName} → {rel.toPerson.displayName}
                  </strong>
                  <p>{rel.relationshipType}</p>
                </div>
                <button className="button danger" onClick={() => deleteRelationship(rel.id)}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
          <form className="panel detail-section form-grid" onSubmit={saveRelationship}>
            <h2>新增关系</h2>
            <select className="select" value={relationForm.fromPersonId} onChange={(e) => setRelationForm({ ...relationForm, fromPersonId: e.target.value })} required>
              <option value="">选择上级人物</option>
              {personOptions.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.displayName} · {person.generation}世
                </option>
              ))}
            </select>
            <select className="select" value={relationForm.toPersonId} onChange={(e) => setRelationForm({ ...relationForm, toPersonId: e.target.value })} required>
              <option value="">选择下级人物</option>
              {personOptions.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.displayName} · {person.generation}世
                </option>
              ))}
            </select>
            <select className="select" value={relationForm.relationshipType} onChange={(e) => setRelationForm({ ...relationForm, relationshipType: e.target.value })}>
              <option value="biological_parent">父子</option>
              <option value="heir_parent">嗣子</option>
              <option value="adoptive_parent">养子</option>
            </select>
            <button className="button">
              <Plus size={16} /> 新增关系
            </button>
          </form>
        </section>
      ) : null}

    </main>
  );
}
