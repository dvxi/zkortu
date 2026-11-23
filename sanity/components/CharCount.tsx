"use client";

import type { PortableTextBlock } from "@portabletext/react";
import { Flex, Stack, Text } from "@sanity/ui";
import type { ComponentType } from "react";
import type { InputProps, StringInputProps } from "sanity";
import { pluralPl } from "../../lib/format";

const fmt = (n: number) => n.toLocaleString("pl-PL");

function Counter({ chars, words, limit }: { chars: number; words?: number; limit?: number }) {
  const over = limit !== undefined && chars > limit;
  return (
    <Flex justify="flex-end">
      <Text size={1} muted={!over} style={over ? { color: "var(--card-badge-caution-fg-color, #b45309)" } : undefined}>
        {fmt(chars)}
        {limit !== undefined ? ` / ${fmt(limit)}` : ""} {pluralPl(limit !== undefined ? limit : chars, "znak", "znaki", "znaków")}
        {words !== undefined ? ` · ${fmt(words)} ${pluralPl(words, "słowo", "słowa", "słów")}` : ""}
      </Text>
    </Flex>
  );
}

/** String/text input with a live character count; `limit` is shown as a hint, not enforced. */
export function charCountInput(limit?: number): ComponentType<StringInputProps> {
  function CharCountInput(props: StringInputProps) {
    return (
      <Stack gap={2}>
        {props.renderDefault(props)}
        <Counter chars={(props.value ?? "").length} limit={limit} />
      </Stack>
    );
  }
  return CharCountInput;
}

/** Plain text of a Portable Text value: block children joined, blocks separated by a space. */
export function portableTextPlain(blocks: PortableTextBlock[] | undefined): string {
  return (blocks ?? [])
    .filter((b) => b._type === "block")
    .map((b) => ((b as { children?: Array<{ text?: string }> }).children ?? []).map((c) => c.text ?? "").join(""))
    .join(" ")
    .trim();
}

/** Article body input with character and word counts (spaces included, like newsroom counts). */
export function PortableTextCountInput(props: InputProps) {
  const text = portableTextPlain(props.value as PortableTextBlock[] | undefined);
  const words = text ? text.split(/\s+/).length : 0;
  return (
    <Stack gap={2}>
      {props.renderDefault(props)}
      <Counter chars={text.length} words={words} />
    </Stack>
  );
}
