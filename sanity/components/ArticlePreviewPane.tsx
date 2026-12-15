"use client";

import { Button, Flex } from "@sanity/ui";
import { useEffect, useRef, useState } from "react";

/**
 * "Podgląd" tab of an article: the site's article layout in an iframe, fed the document
 * being edited (draft included) over postMessage, so it updates while typing. Nothing is
 * fetched with editor credentials; the preview page only trusts this origin's messages.
 */
export function ArticlePreviewPane(props: { document: { displayed: Record<string, unknown> } }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [readyCount, setReadyCount] = useState(0);
  const [mobile, setMobile] = useState(false);
  const doc = props.document.displayed;

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === frame.current?.contentWindow && e.data?.type === "zkortu-preview-ready") setReadyCount((c) => c + 1);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!readyCount) return;
    const timer = setTimeout(() => frame.current?.contentWindow?.postMessage({ type: "zkortu-preview", doc }, window.location.origin), 150);
    return () => clearTimeout(timer);
  }, [doc, readyCount]);

  return (
    <Flex direction="column" style={{ height: "100%" }}>
      <Flex gap={2} padding={2} justify="center">
        <Button text="Komputer" mode={mobile ? "bleed" : "default"} fontSize={1} padding={2} onClick={() => setMobile(false)} />
        <Button text="Telefon" mode={mobile ? "default" : "bleed"} fontSize={1} padding={2} onClick={() => setMobile(true)} />
      </Flex>
      <iframe
        ref={frame}
        title="Podgląd artykułu"
        src="/podglad/artykul"
        style={{ flex: 1, width: mobile ? 390 : "100%", maxWidth: "100%", margin: "0 auto", border: 0, background: "#fff" }}
      />
    </Flex>
  );
}
