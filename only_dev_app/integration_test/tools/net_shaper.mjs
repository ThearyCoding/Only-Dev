// Network shaping proxy for feed measurements on the Android emulator
// (docs/video_fast_start_plan.md, Phase 6). The emulator's own
// `adb emu network speed/delay` presets are not applied to traffic on
// current system images, and Network Link Conditioner needs admin rights.
//
//   node integration_test/tools/net_shaper.mjs 8888 12000 4000 60   # "LTE"
//   node integration_test/tools/net_shaper.mjs 8888 1500 750 150    # weak 4G / 3G
//   adb shell settings put global http_proxy 10.0.2.2:8888
//   fvm flutter test integration_test/feed_start_time_test.dart -d emulator-5554 --flavor prod
//   adb shell settings put global http_proxy :0                      # undo
//
// Arguments: <port> <down kbit/s> <up kbit/s> <rtt ms>. Only HTTPS (CONNECT)
// traffic that follows the Android system proxy is shaped: the video player
// (ExoPlayer) does; Dart's HttpClient (API calls) does not.
import net from 'node:net';
const [port, downK, upK, rtt] = process.argv.slice(2).map(Number);
const half = rtt / 2;
// One shared link per direction (like a real radio link).
function shaper(kbit) {
  const bytesPerMs = (kbit * 1000) / 8 / 1000;
  let nextFree = 0;
  return (sock, chunk) => {
    const now = Date.now();
    const start = Math.max(now, nextFree);
    nextFree = start + chunk.length / bytesPerMs;
    const at = nextFree + half - now;
    setTimeout(() => { if (!sock.destroyed) sock.write(chunk); }, at);
  };
}
const down = shaper(downK), up = shaper(upK);
let bytesDown = 0, conns = 0;
const hosts = new Map();
const bytesByHost = new Map();
net.createServer((client) => {
  client.once('data', (head) => {
    const line = head.toString('latin1').split('\r\n')[0];
    const m = /^CONNECT ([^:\s]+):(\d+)/.exec(line);
    if (!m) { client.end('HTTP/1.1 405 Only CONNECT\r\n\r\n'); return; }
    conns++; hosts.set(m[1], (hosts.get(m[1]) ?? 0) + 1);
    const upstream = net.connect(Number(m[2]), m[1], () => {
      // Handshake costs one RTT.
      setTimeout(() => client.write('HTTP/1.1 200 Connection Established\r\n\r\n'), rtt);
    });
    upstream.on('data', (c) => {
      bytesDown += c.length;
      bytesByHost.set(m[1], (bytesByHost.get(m[1]) ?? 0) + c.length);
      down(client, c);
    });
    client.on('data', (c) => up(upstream, c));
    const close = () => { client.destroy(); upstream.destroy(); };
    upstream.on('error', close); client.on('error', close);
    upstream.on('close', () => setTimeout(close, rtt + 50)); client.on('close', close);
  });
}).listen(port, '127.0.0.1', () => console.log(`shaper :${port} down=${downK}k up=${upK}k rtt=${rtt}ms`));
// Every 10 s: totals, then MB per host (filter on the video host).
setInterval(() => {
  const mb = Object.fromEntries([...bytesByHost].map(([h, b]) => [h, +(b / 1e6).toFixed(2)]));
  console.log(`stats conns=${conns} MBdown=${(bytesDown / 1e6).toFixed(2)} connsByHost=${JSON.stringify(Object.fromEntries(hosts))} MBByHost=${JSON.stringify(mb)}`);
}, 10000).unref?.();
