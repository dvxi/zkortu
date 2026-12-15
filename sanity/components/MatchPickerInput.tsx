"use client";

import { Button, Card, Checkbox, Flex, Spinner, Stack, Text, TextInput } from "@sanity/ui";
import { useEffect, useMemo, useState } from "react";
import { set, unset, type ObjectInputProps } from "sanity";
import { snapshotFromMatch, type MatchSnapshot } from "../../lib/article-blocks";
import { normalizeName } from "../../lib/countries";
import { todayIso } from "../../lib/format";
import type { LiveMatch } from "../../lib/types";

interface Loaded {
  key: string;
  matches: LiveMatch[];
  error: string | null;
}

const describe = (m: Pick<MatchSnapshot, "tournament" | "round" | "date" | "time" | "statusLabel" | "sets">) =>
  [m.tournament, m.round, m.date, m.time, m.sets || m.statusLabel].filter(Boolean).join(" · ");

/**
 * Picks a match from the site's own results (/api/matches, same origin as the Studio)
 * and stores a snapshot; the article then shows fresh scores and stats from the API.
 */
export function MatchPickerInput(props: ObjectInputProps) {
  const value = props.value as MatchSnapshot | undefined;
  const [editing, setEditing] = useState(!value?.matchId);
  const [date, setDate] = useState(todayIso());
  const [all, setAll] = useState(false);
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = `${date}:${all ? "all" : "tour"}`;

  useEffect(() => {
    if (!editing || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    let active = true;
    fetch(`/api/matches?date=${date}&scope=${all ? "all" : "tour"}`)
      .then(async (r) => {
        const data = (await r.json()) as { matches?: LiveMatch[]; error?: string };
        if (active) setLoaded({ key, matches: data.matches ?? [], error: r.ok ? null : data.error ?? "Brak danych" });
      })
      .catch(() => active && setLoaded({ key, matches: [], error: "Nie udało się pobrać meczów." }));
    return () => {
      active = false;
    };
  }, [editing, date, all, key]);

  const list = useMemo(() => {
    if (!loaded || loaded.key !== key) return null;
    const q = normalizeName(query.trim());
    return loaded.matches.filter((m) => !q || normalizeName(`${m.player1.name} ${m.player2.name} ${m.tournament}`).includes(q)).slice(0, 50);
  }, [loaded, key, query]);

  if (value?.matchId && !editing) {
    return (
      <Card padding={3} radius={2} border tone="positive">
        <Flex align="center" gap={3}>
          <Stack gap={2} flex={1}>
            <Text weight="semibold">{value.player1} – {value.player2}</Text>
            <Text size={1} muted>{describe(value)}</Text>
          </Stack>
          <Button text="Zmień mecz" mode="ghost" onClick={() => setEditing(true)} disabled={props.readOnly} />
          <Button text="Usuń" mode="bleed" tone="critical" onClick={() => { props.onChange(unset()); setEditing(true); }} disabled={props.readOnly} />
        </Flex>
      </Card>
    );
  }

  return (
    <Stack gap={3}>
      <Flex gap={3} align="center" wrap="wrap">
        <TextInput type="date" value={date} onChange={(e) => setDate(e.currentTarget.value)} style={{ minWidth: 160 }} />
        <Flex as="label" align="center" gap={2}>
          <Checkbox checked={all} onChange={(e) => setAll(e.currentTarget.checked)} />
          <Text size={1}>także Challenger i ITF</Text>
        </Flex>
        {value?.matchId && <Button text="Anuluj" mode="bleed" onClick={() => setEditing(false)} />}
      </Flex>
      <TextInput placeholder="Szukaj zawodnika lub turnieju (np. Świątek)" value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
      {list === null ? (
        <Flex padding={3} justify="center"><Spinner muted /></Flex>
      ) : loaded?.error ? (
        <Text size={1} muted>{loaded.error}</Text>
      ) : list.length === 0 ? (
        <Text size={1} muted>Brak meczów tego dnia{query ? " dla tego wyszukiwania" : ""}. Zmień datę.</Text>
      ) : (
        <Stack gap={1} style={{ maxHeight: 320, overflowY: "auto" }}>
          {list.map((m) => {
            const snap = snapshotFromMatch(m);
            return (
              <Card
                key={m.id}
                as="button"
                type="button"
                padding={3}
                radius={2}
                border
                style={{ textAlign: "left", cursor: "pointer" }}
                disabled={props.readOnly}
                onClick={() => {
                  props.onChange(set(snap));
                  setEditing(false);
                }}
              >
                <Stack gap={2}>
                  <Text size={1} weight="semibold">{m.player1.name} – {m.player2.name}{m.isDoubles ? " (debel)" : ""}</Text>
                  <Text size={0} muted>{describe(snap)}</Text>
                </Stack>
              </Card>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
