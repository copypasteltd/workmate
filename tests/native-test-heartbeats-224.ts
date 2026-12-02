import type { VideoSystem, VideoClient } from "./desktop-video-fixture.js";
import { videoCall } from "./desktop-video-fixture.js";

/** Protocol fixture only: behave like the connected Desktop, never write leases
 * or extend startup/credential deadlines. A deliberate expiry test stops its pump. */
export function nativeTestHeartbeats224(system: () => VideoSystem) {
  const pumps = new Map<string, { timer: ReturnType<typeof setInterval>; pending?: Promise<void>; stopped: boolean }>();
  const stop = async (url: string) => {
    const p = pumps.get(url); if (!p) return;
    p.stopped = true; clearInterval(p.timer); pumps.delete(url); await p.pending;
  };
  const start = (url: string, client: VideoClient) => {
    if (pumps.has(url)) return;
    const p = { timer: undefined as unknown as ReturnType<typeof setInterval>, stopped: false, pending: undefined as Promise<void> | undefined };
    const beat = () => { if (p.stopped || p.pending) return;
      p.pending = videoCall(system(), client, "POST", url + "/heartbeat", {}).then(reply => {
        if (reply.status !== 200 || !["running", "needs_input"].includes(reply.data.status) || reply.data.cancel_requested) {
          p.stopped = true; clearInterval(p.timer); pumps.delete(url);
        }
      }).catch(() => { p.stopped = true; clearInterval(p.timer); pumps.delete(url); }).finally(() => { p.pending = undefined; });
    };
    p.timer = setInterval(beat, 8000); p.timer.unref(); pumps.set(url, p);
  };
  const call = async (client: VideoClient | undefined, method: string, url: string, body?: unknown, key?: string) => {
    const taskURL = url.slice(0, url.lastIndexOf("/"));
    const terminal = method === "POST" && (url.endsWith("/finish") || url.endsWith("/cancel"));
    const wasTracked = terminal && pumps.has(taskURL);
    if (terminal) await stop(taskURL);
    const reply = await videoCall(system(), client, method, url, body, key);
    if (wasTracked && client && reply.status !== 200) start(taskURL, client);
    if (client && reply.status === 200 && method === "POST" && url.endsWith("/start") && reply.data.state === "running") start(url.slice(0, -6), client);
    return reply;
  };
  return { call, stop, track: start, stopAll: async () => { await Promise.all([...pumps.keys()].map(stop)); } };
}
