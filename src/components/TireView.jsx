import { useEffect, useRef } from "react";

export default function TireView() {
  const view = useRef(null);
  useEffect(() => {
    const element = view.current;
    let disposed = false;
    let release;
    import("../lib/tireView.js").then(({ mountTire }) => {
      if (!disposed) release = mountTire(element);
    }).catch(() => element.classList.add("tire-unavailable"));
    return () => {
      disposed = true;
      release?.();
    };
  }, []);

  return (
    <div className="tire-view" ref={view}>
      <div className="tire-ring" aria-hidden="true" />
      <canvas aria-hidden="true" />
    </div>
  );
}
