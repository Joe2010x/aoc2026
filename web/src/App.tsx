import { useEffect, useMemo, useState } from "react";

import type { DayProgress, Progress } from "./types";

/** `BASE_URL` is `/` in dev and `/<repo>/` on GitHub Pages. */
const BASE = import.meta.env.BASE_URL;

type Filter = "all" | "solved" | "todo";

function useProgress(): { data: Progress | null; error: string | null } {
  const [data, setData] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`${BASE}progress.json`, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status} for progress.json`);
        return response.json() as Promise<Progress>;
      })
      .then((json) => {
        if (alive) setData(json);
      })
      .catch((cause: Error) => {
        if (alive) setError(cause.message);
      });
    return () => {
      alive = false;
    };
  }, []);

  return { data, error };
}

function Star({ filled, label }: { filled: boolean; label: string }) {
  return (
    <svg
      className={filled ? "star star--filled" : "star"}
      viewBox="0 0 24 24"
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.4l6.5-.9L12 2.6z" />
    </svg>
  );
}

function DayCard({ day }: { day: DayProgress }) {
  const solved = day.stars;
  const status = solved === 2 ? "complete" : solved === 1 ? "half" : day.hasSolution ? "started" : "empty";

  return (
    <article className={`card card--${status}`}>
      <header className="card__head">
        <span className="card__day">{String(day.day).padStart(2, "0")}</span>
        <span className="card__stars">
          <Star filled={day.stars >= 1} label={`part 1 of day ${day.day}`} />
          <Star filled={day.stars === 2} label={`part 2 of day ${day.day}`} />
        </span>
      </header>

      <h2 className="card__title">{day.hasFolder ? day.title : "not started"}</h2>

      <div className="card__meta">
        {day.hasSolution ? (
          <span className="badge badge--ok">code ✓</span>
        ) : (
          <span className="badge">no code</span>
        )}
        {day.hasInput ? <span className="badge badge--ok">input ✓</span> : <span className="badge">no input</span>}
        {day.bonusStars > 0 ? (
          <span
            className="badge badge--ok"
            title="Extra star awarded by adventofcode.com for completing the whole calendar"
          >
            completion ★
          </span>
        ) : null}
      </div>

      <footer className="card__links">
        <a href={day.puzzleUrl} target="_blank" rel="noreferrer">
          puzzle ↗
        </a>
        {day.codeUrl ? (
          <a href={day.codeUrl} target="_blank" rel="noreferrer">
            solution ↗
          </a>
        ) : (
          <span className="muted">solution —</span>
        )}
      </footer>
    </article>
  );
}

export default function App() {
  const { data, error } = useProgress();
  const [filter, setFilter] = useState<Filter>("all");

  const days = useMemo(() => {
    if (!data) return [];
    if (filter === "solved") return data.days.filter((day) => day.stars > 0);
    if (filter === "todo") return data.days.filter((day) => day.stars === 0);
    return data.days;
  }, [data, filter]);

  const percent = data ? Math.round((data.stars / data.maxStars) * 100) : 0;

  return (
    <main className="page">
      <header className="hero">
        <p className="hero__eyebrow">{data?.event ?? "Advent of Code 2026"}</p>
        <h1 className="hero__title">
          {data ? data.stars : "–"}
          <span className="hero__slash">/</span>
          <span className="hero__max">{data?.maxStars ?? 24}</span>
          <span className="hero__unit">stars</span>
        </h1>
        <div className="bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="bar__fill" style={{ width: `${percent}%` }} />
        </div>
        <p className="hero__note">
          {data
            ? `${data.solvedDays} of ${data.days.length} days fully solved · ${percent}% of the way to a perfect December`
            : error
              ? `could not load progress.json: ${error}`
              : "loading progress.json…"}
        </p>
      </header>

      <nav className="filters" aria-label="filter days">
        {(["all", "solved", "todo"] as Filter[]).map((value) => (
          <button
            key={value}
            type="button"
            className={value === filter ? "filter filter--active" : "filter"}
            onClick={() => setFilter(value)}
          >
            {value}
          </button>
        ))}
      </nav>

      <section className="grid">
        {days.map((day) => (
          <DayCard key={day.day} day={day} />
        ))}
      </section>

      <footer className="foot">
        {data ? <span>generated {new Date(data.generatedAt).toLocaleString()}</span> : null}
        {data ? (
          <a href={data.repoUrl} target="_blank" rel="noreferrer">
            source on GitHub ↗
          </a>
        ) : null}
        <a href="https://adventofcode.com/2026" target="_blank" rel="noreferrer">
          adventofcode.com/2026 ↗
        </a>
      </footer>
    </main>
  );
}
