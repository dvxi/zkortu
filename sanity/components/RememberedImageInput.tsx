"use client";

import { useEffect, useRef } from "react";
import { set, useClient, type ObjectInputProps } from "sanity";

/**
 * Image fields remember their metadata on the image asset itself, so the same photo
 * picked again from the library comes with its alt text, caption and credit filled in.
 *
 * - selecting an asset copies the asset's remembered values into the fields;
 * - editing a field writes the value back to the asset (debounced).
 *
 * Only fields that exist on the image type are synced (player photos have a credit only).
 */
const FIELD_TO_ASSET = { alt: "altText", caption: "description", credit: "creditLine" } as const;
type FieldName = keyof typeof FIELD_TO_ASSET;
type AssetMeta = Partial<Record<(typeof FIELD_TO_ASSET)[FieldName], string | null>>;

export function RememberedImageInput(props: ObjectInputProps) {
  const client = useClient({ apiVersion: "2024-01-01" });
  const { value, onChange, readOnly, schemaType } = props;
  const assetId = (value as { asset?: { _ref?: string } } | undefined)?.asset?._ref;
  const fieldNames = (schemaType.fields ?? []).map((f) => f.name).filter((n): n is FieldName => n in FIELD_TO_ASSET);
  const fieldsKey = fieldNames.join(",");
  const values = value as Record<string, unknown> | undefined;
  const current = fieldNames.map((f) => (typeof values?.[f] === "string" ? (values[f] as string).trim() : ""));
  const currentKey = current.join("\u0000");

  const remembered = useRef<{ assetId?: string; meta: AssetMeta }>({ meta: {} });
  const seenAsset = useRef(assetId);

  // Load the asset's remembered values; when the asset was just picked, fill the fields.
  useEffect(() => {
    if (!assetId) return;
    const picked = seenAsset.current !== assetId;
    seenAsset.current = assetId;
    let active = true;
    client
      .fetch<AssetMeta | null>(`*[_id == $id][0]{ altText, description, creditLine }`, { id: assetId })
      .then((meta) => {
        if (!active) return;
        remembered.current = { assetId, meta: meta ?? {} };
        if (!picked || readOnly || !meta) return;
        const patches = fieldsKey
          .split(",")
          .filter(Boolean)
          .flatMap((f) => {
            const v = meta[FIELD_TO_ASSET[f as FieldName]];
            return v ? [set(v, [f])] : [];
          });
        if (patches.length) onChange(patches);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // onChange is stable per field; re-running only on asset change is intended
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetId, client, fieldsKey, readOnly]);

  // Write edited values back to the asset so the next use is prefilled.
  useEffect(() => {
    if (!assetId || readOnly) return;
    const timer = setTimeout(() => {
      if (remembered.current.assetId !== assetId) return;
      const changes: AssetMeta = {};
      fieldsKey.split(",").filter(Boolean).forEach((f, i) => {
        const key = FIELD_TO_ASSET[f as FieldName];
        const v = currentKey.split("\u0000")[i] ?? "";
        if (v && v !== (remembered.current.meta[key] ?? "")) changes[key] = v;
      });
      if (Object.keys(changes).length === 0) return;
      remembered.current.meta = { ...remembered.current.meta, ...changes };
      client.patch(assetId).set(changes).commit({ visibility: "async" }).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [assetId, client, currentKey, fieldsKey, readOnly]);

  return props.renderDefault(props);
}
