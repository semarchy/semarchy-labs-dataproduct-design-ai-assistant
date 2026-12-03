// Short file locks under <project>/.sdp/, so agents working in parallel on one data product
// neither write the same files at once (`apply.lock`, held while a bundle is read, merged and
// written) nor compile into the same out/ folder (`build.lock`, held while sem-design builds).
// Sunset: with `apply` (when sem-design generates, P3) and `build` (when sem-design builds with
// real exit codes and its own guard against concurrent builds, P1).
//
// A lock is a file created with O_EXCL (`wx`), holding {pid, host, command, since, token}.
// It is stale, and taken over, when its process is gone (same host) or it is older than
// `staleMs`. The caller releases it in a `finally`; an exit or a signal releases it too, and a
// killed process leaves a lock that the next caller finds stale. The .sdp/ folder stays (it
// also holds the bundles): removing it while another process creates its lock fails that one.
// Limits: a network folder without O_EXCL semantics does not serialise; a process on another
// host is judged by age only; two callers taking over the same stale lock in the same
// millisecond can both win (each checks the token before removing it, which narrows it).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const held = new Map(); // lock file → token
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'];
let hooked = false;

const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.max(1, ms));

function alive(pid) {
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

// The lock's content and age; null when there is no lock (or it vanished while being read).
export function readLock(file) {
  let stat, text;
  try { stat = fs.statSync(file); text = fs.readFileSync(file, 'utf8'); } catch { return null; }
  let info = {};
  try { info = JSON.parse(text); } catch { /* being written, or torn: judged by age */ }
  const since = Date.parse(info.since) || stat.mtimeMs;
  return { ...info, ageMs: Math.max(0, Date.now() - since) };
}

function stale(info, staleMs) {
  if (info.ageMs > staleMs) return true;
  return info.host === os.hostname() && Number.isInteger(info.pid) && info.pid !== process.pid && !alive(info.pid);
}

// Removes a stale lock only if it is still the one judged stale.
function removeStale(file, info) {
  const now = readLock(file);
  if (!now) return true;
  if ((now.token ?? null) !== (info.token ?? null)) return true;
  try { fs.unlinkSync(file); return true; } catch (e) { return e.code === 'ENOENT'; }
}

function release(file) {
  const token = held.get(file);
  if (token === undefined) return;
  held.delete(file);
  try { if (JSON.parse(fs.readFileSync(file, 'utf8')).token === token) fs.unlinkSync(file); } catch { /* already gone */ }
  if (!held.size) unhook();
}

const releaseAll = () => { for (const f of [...held.keys()]) release(f); };
function onSignal(sig) { releaseAll(); process.exit(128 + (os.constants.signals[sig] ?? 0)); }
function hook() {
  if (hooked) return;
  hooked = true;
  process.on('exit', releaseAll);
  for (const s of SIGNALS) process.on(s, onSignal);
}
function unhook() {
  if (!hooked) return;
  hooked = false;
  process.off('exit', releaseAll);
  for (const s of SIGNALS) process.off(s, onSignal);
}

// Takes the lock, waiting up to waitMs while another live process holds it.
// Answers { ok: true, release } or { ok: false, holder: { pid, host, command, ageMs } }.
export function acquire(file, { staleMs = 60_000, waitMs = 0, command = '' } = {}) {
  if (held.has(file)) return { ok: true, release: () => {} };
  const token = randomUUID();
  const deadline = Date.now() + waitMs;
  for (let tries = 0; ; tries++) {
    if (tries > 1000) throw new Error(`cannot take ${file}: the folder keeps changing`);
    let fd = null;
    // Created again on each try, in case someone removed the folder meanwhile.
    try { fs.mkdirSync(path.dirname(file), { recursive: true }); fd = fs.openSync(file, 'wx'); }
    catch (e) { if (e.code === 'ENOENT') continue; if (e.code !== 'EEXIST') throw e; }
    if (fd !== null) {
      try { fs.writeSync(fd, JSON.stringify({ pid: process.pid, host: os.hostname(), command, since: new Date().toISOString(), token })); }
      finally { fs.closeSync(fd); }
      held.set(file, token);
      hook();
      return { ok: true, release: () => release(file) };
    }
    const info = readLock(file);
    if (!info) continue; // released between our open and our read
    if (stale(info, staleMs) && removeStale(file, info)) continue;
    if (Date.now() >= deadline) return { ok: false, holder: { pid: info.pid ?? null, host: info.host ?? null, command: info.command ?? null, ageMs: info.ageMs } };
    sleep(Math.min(100, deadline - Date.now()));
  }
}

// "pid 4242 (apply, 3 s ago)": how a busy answer names the holder.
export function holderText(h) {
  return `pid ${h.pid ?? '?'}${h.host && h.host !== os.hostname() ? ` on ${h.host}` : ''} (${h.command || 'unknown command'}, ${Math.round(h.ageMs / 1000)} s ago)`;
}

// The project's lock folder, from the data product folder (<project>/src/<DataProduct>).
export const lockFile = (dpFolder, name) => path.join(path.dirname(path.dirname(path.resolve(dpFolder))), '.sdp', `${name}.lock`);
