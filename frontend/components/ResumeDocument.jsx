import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { getTemplateById } from "../data/resumeTemplates.js";
import { normalizeResumeForPdf } from "../utils/resumePdfQuality.js";
import { A4_WIDTH_PX, getTemplatePreviewDesignSettings } from "../utils/templatePreviewDefaults.js";
import DesignableResumePreview from "./ResumePdf/common/DesignableResumePreview.jsx";

/*
 * A saved resume as it will be downloaded: a scaled preview on screen, and a
 * full-size off-screen copy (the forwarded ref) that the PDF export reads.
 */
const ResumeDocument = forwardRef(function ResumeDocument({ resume }, exportRef) {
  const boxRef = useRef(null);
  const pageRef = useRef(null);
  const [scale, setScale] = useState(0.5);
  const [height, setHeight] = useState(0);
  const template = getTemplateById(resume.templateId);
  const data = useMemo(() => normalizeResumeForPdf(resume.data).data, [resume]);
  const design = useMemo(() => ({ ...getTemplatePreviewDesignSettings(template), ...resume.designSettings }), [resume, template]);

  useEffect(() => {
    const box = boxRef.current;
    const page = pageRef.current;
    const update = () => {
      setScale(Math.min(1, box.clientWidth / A4_WIDTH_PX));
      setHeight(page.offsetHeight);
    };
    const observer = new ResizeObserver(update);
    observer.observe(box);
    observer.observe(page);
    update();
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={boxRef} className="max-h-[560px] overflow-y-auto overflow-x-hidden rounded-lg border border-slate-200 bg-slate-100">
        <div style={{ height: height * scale, overflow: "hidden" }}>
          <div ref={pageRef} style={{ width: A4_WIDTH_PX, transform: `scale(${scale})`, transformOrigin: "top left", background: "#fff" }}>
            <DesignableResumePreview selectedTemplate={template} resumeData={data} designSettings={design} mode="preview" />
          </div>
        </div>
      </div>
      <div className="pointer-events-none fixed -left-[10000px] top-0" aria-hidden>
        <div ref={exportRef} style={{ width: A4_WIDTH_PX, background: "#fff" }}>
          <DesignableResumePreview selectedTemplate={template} resumeData={data} designSettings={design} mode="pdf" />
        </div>
      </div>
    </>
  );
});

export default ResumeDocument;
