import { useEffect, useRef, useState } from 'react';

// WebGL 2 is asked for before anything is downloaded: without it the tiles keep their flat icons.
// Asked once per page, and the test context is let go at once (browsers cap live contexts).
let glOk;
function hasGL() {
  if (glOk === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      glOk = !!gl;
      if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      glOk = false;
    }
  }
  return glOk;
}

/**
 * The site's 3D tools over a grid of category tiles.
 *
 * Put `hostRef` on the element that wraps the tiles (each tile carries data-tool="slug" and holds an
 * .area__stage), and `slotRef` on an empty element laid over it. `signature` is any value that changes
 * when tiles are added, removed or reordered (the list of slugs, say).
 *
 * Three.js and the tools are fetched only when this runs, and only if the browser can draw them.
 * `live` turns true once the first frame is on screen; until then, and whenever 3D is not available
 * (no WebGL, a failed download, a lost context), the flat icons stay. Under reduced motion the stage
 * draws a still frame.
 */
export default function useToolStage(signature) {
  const hostRef = useRef(null);
  const slotRef = useRef(null);
  const stageRef = useRef(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const slot = slotRef.current;
    if (!host || !slot || !hasGL()) return undefined;

    let cancelled = false;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    import('./toolStage.js')
      .then(({ createToolStage }) => {
        if (cancelled) return;
        try {
          stageRef.current = createToolStage(host, slot, {
            reduce,
            onLive: () => setLive(true),
            onLost: () => setLive(false),
          });
        } catch (err) {
          slot.replaceChildren(); // a stage that failed half way leaves its canvas behind
          throw err;
        }
      })
      .catch((err) => {
        console.warn('[70.30] 3D tools off:', err);
      });

    return () => {
      cancelled = true;
      if (stageRef.current) stageRef.current.dispose();
      stageRef.current = null;
    };
  }, []);

  // the tiles changed: let the stage find them again
  useEffect(() => {
    if (stageRef.current) stageRef.current.sync();
  }, [signature]);

  return { hostRef, slotRef, live };
}
