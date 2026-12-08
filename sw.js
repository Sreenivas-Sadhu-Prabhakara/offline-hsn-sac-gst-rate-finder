/* Offline-first: precache the whole app, serve from cache, refresh the cache in the background.
   Bump VERSION whenever a file below changes so old caches are dropped. */
"use strict";
var VERSION = "hsnfinder-v1";
var FILES = ["./", "index.html", "manifest.webmanifest", "assets/style.css", "assets/accent.css", "assets/tool.css",
  "assets/theme-init.js", "assets/ui.js", "assets/data.js", "assets/finder.js", "assets/app.js", "assets/favicon.svg"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) { if (res.ok) c.put(req, res.clone()); return res; });
      if (hit) { net.catch(function () {}); return hit; }
      return net;
    });
  }));
});
