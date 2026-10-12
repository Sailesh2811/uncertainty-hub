import { useCallback, useEffect, useRef, useState } from "react";
import type { MachineController } from "@lab-sc/systems/MachineController";

type Props = {
  onReady: (controller: MachineController) => void;
  onLoadingChange: (loading: boolean) => void;
};

/**
 * Mounts the imperative 3D stack.
 *
 * The whole engine — Three.js, GSAP, every geometry builder — is behind a
 * dynamic import, so none of it is in the initial bundle and the shell paints
 * before any of it is fetched. The effect's cleanup disposes the controller,
 * which disposes the renderer, the registry, every cloned material and every
 * geometry: a remount must not leak a WebGL context.
 */
export function MachineView({ onReady, onLoadingChange }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState<string | null>(null);

  // The mount effect must run exactly once — remounting would destroy and
  // rebuild the whole scene. These refs let it call the current callbacks
  // without depending on their identity. Writing a ref during render is not
  // safe under concurrent rendering, so the update happens in an effect.
  const readyRef = useRef(onReady);
  const loadingRef = useRef(onLoadingChange);
  useEffect(() => {
    readyRef.current = onReady;
    loadingRef.current = onLoadingChange;
  }, [onReady, onLoadingChange]);

  const setMount = useCallback((node: HTMLDivElement | null) => {
    mountRef.current = node;
  }, []);

  useEffect(() => {
    let cancelled = false;
    let controller: MachineController | null = null;

    void (async () => {
      try {
        const { MachineController: Controller } = await import("@lab-sc/systems/MachineController");
        if (cancelled || !mountRef.current) return;

        controller = new Controller(mountRef.current);
        // Registers every scale-ladder stage but builds only the outermost;
        // the chip, transmon and junction are not fetched until descended into.
        await controller.initialise();

        if (cancelled) {
          controller.dispose();
          return;
        }
        readyRef.current(controller);
        loadingRef.current(false);
      } catch (error) {
        if (cancelled) return;
        // A WebGL failure must not leave a blank page with no explanation.
        setFailed(error instanceof Error ? error.message : String(error));
        loadingRef.current(false);
      }
    })();

    return () => {
      cancelled = true;
      controller?.dispose();
    };
  }, []);

  if (failed) {
    return (
      <div className="stage-mount" role="alert" style={{ display: "grid", placeItems: "center", padding: 24 }}>
        <div style={{ maxWidth: 420, textAlign: "center" }}>
          <p className="eyebrow" style={{ marginBottom: 8 }}>3D view unavailable</p>
          <p className="prose">
            The interactive model could not start in this browser. The written explanations
            remain available from the component list.
          </p>
          <p className="prose" style={{ color: "var(--text-faint)", fontSize: 11, marginTop: 10 }}>
            {failed}
          </p>
        </div>
      </div>
    );
  }

  return <div ref={setMount} className="stage-mount" />;
}
