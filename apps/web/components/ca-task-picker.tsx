"use client";

import { useState } from "react";

import type { EventCaTask } from "@droptracker/api-types";

import { searchCaTasks } from "@/lib/events";
import { useT } from "@/lib/i18n/areas/events";

/** Picks combat achievements by name: a search over the whole list, showing
 * each one's boss, tier and what it asks for, with the picked ones as chips. */
export function CaTaskPicker({
  tasks,
  loaded,
  value,
  onChange,
  inputClassName,
}: {
  tasks: EventCaTask[];
  loaded: boolean;
  value: string[];
  onChange: (names: string[]) => void;
  inputClassName: string;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const results = searchCaTasks(tasks, query, value);
  const add = (name: string) => {
    onChange([...value, name]);
    setQuery("");
  };

  return (
    <div className="grid gap-2">
      <label className="grid gap-1 text-sm">
        <span className="text-osrs-parchment-dark/80">{t("Find an achievement")}</span>
        <input
          type="text"
          value={query}
          placeholder={t("Name, boss or tier")}
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // never submits the task form
            if (results[0]) add(results[0].name);
          }}
          className={inputClassName}
        />
      </label>
      {loaded && tasks.length === 0 ? (
        <p className="text-osrs-red text-xs">
          {t("The achievement list didn't load. Close this form and open it again.")}
        </p>
      ) : (
        loaded &&
        query.trim() !== "" &&
        results.length === 0 && (
          <p className="text-osrs-parchment-dark/60 text-xs">
            {t("No achievement matches “{query}”.", { query: query.trim() })}
          </p>
        )
      )}
      {results.length > 0 && (
        <ul className="border-osrs-bronze/40 max-h-64 overflow-y-auto rounded border">
          {results.map((task) => (
            <li key={task.name}>
              <button
                type="button"
                onClick={() => add(task.name)}
                className="hover:bg-osrs-brown-dark/70 grid w-full gap-0.5 px-3 py-2 text-left"
              >
                <span className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="text-osrs-parchment">{task.name}</span>
                  <span className="text-osrs-parchment-dark/60 text-xs">
                    {[task.monster, task.tier].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="text-osrs-parchment-dark/60 text-xs">{task.description}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {value.length > 0 && (
        <ul className="grid gap-1.5">
          {value.map((name) => {
            const task = tasks.find((x) => x.name.toLowerCase() === name.toLowerCase());
            return (
              <li
                key={name}
                className="border-osrs-bronze/40 bg-osrs-brown-dark/50 flex items-start gap-2 rounded border px-2 py-1.5 text-xs"
              >
                <span className="min-w-0 flex-1">
                  <span className="text-osrs-parchment">{name}</span>
                  {task && (
                    <span className="text-osrs-parchment-dark/60">
                      {" "}
                      {[task.monster, task.tier].filter(Boolean).join(" · ")}
                      <span className="block">{task.description}</span>
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((n) => n !== name))}
                  className="text-osrs-parchment-dark/60 hover:text-osrs-red"
                  aria-label={t("Remove {name}", { name })}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
