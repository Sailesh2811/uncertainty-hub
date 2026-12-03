import manifest from "../narration/manifest.json";
import { Narrator, type Manifest } from "../../shared/narration";

/**
 * This lab's voice: one clip per step of each guided sequence, recorded by
 * `npm run narration` into ../narration. The clips are bundled as files and
 * fetched one at a time, when their step arrives.
 */
const files = import.meta.glob("../narration/*.mp3", { query: "?url", import: "default", eager: true }) as Record<
  string,
  string
>;

export const narrator = new Narrator(manifest as Manifest, files);
