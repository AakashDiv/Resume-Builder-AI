import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { applyResumeDesign } from "../../../utils/resumeDesign.js";
import { getA4Height, paginateResumeDom } from "../../../utils/resumePaginate.js";

/* Renders a template, lays it out on A4 sheets and marks page edges in the preview. */
export default function PagedResume({ children, revision, designSettings, templateAccent, showGuides, onPageCountChange }) {
  const rootRef = useRef(null);
  const [assetsReady, setAssetsReady] = useState(0);
  const [guides, setGuides] = useState([]);

  // A new key remounts the template, which clears the spacing from the previous pass.
  const counter = useRef(0);
  const layoutKey = useMemo(() => (counter.current += 1), [...revision, assetsReady]);

  useEffect(() => {
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) setAssetsReady((value) => value + 1);
    });
    return () => { active = false; };
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !root.offsetWidth) return undefined;

    applyResumeDesign(root, designSettings, templateAccent);
    const total = paginateResumeDom(root);
    onPageCountChange?.(total);

    const marks = [];
    root.querySelectorAll("[data-resume-page='true']").forEach((page) => {
      const sheet = getA4Height(page);
      for (let index = 1; index * sheet < page.offsetHeight - 2; index += 1) {
        marks.push(page.offsetTop + index * sheet);
      }
    });
    setGuides(marks);

    // Photos change heights once they finish loading.
    const waiting = Array.from(root.querySelectorAll("img")).filter((img) => !img.complete);
    const reflow = () => setAssetsReady((value) => value + 1);
    waiting.forEach((img) => img.addEventListener("load", reflow, { once: true }));
    return () => waiting.forEach((img) => img.removeEventListener("load", reflow));
  }, [layoutKey]);

  return (
    <div ref={rootRef} style={{ position: "relative", width: "210mm" }}>
      <div key={layoutKey}>{children}</div>
      {showGuides
        ? guides.map((top, index) => (
            <div
              key={top}
              data-html2canvas-ignore="true"
              style={{ position: "absolute", left: 0, right: 0, top, borderTop: "2px dashed #94a3b8", pointerEvents: "none" }}
            >
              <span style={{ position: "absolute", right: 6, top: 2, fontSize: 9, color: "#64748b" }}>Page {index + 2}</span>
            </div>
          ))
        : null}
    </div>
  );
}
