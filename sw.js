const CACHE_NAME = "historia-v1";

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./home.html",
    "./sejarah.html",
    "./ar-info.html",
    "./ar-test.html",
    "./about.html",
    "./team.html",
    "./style.css",
    "./historia-bg.jpeg",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png",
    "./apple-touch-icon.png"
];

// Simpan fail penting semasa pemasangan
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(FILES_TO_CACHE);
        })
    );

    self.skipWaiting();
});

// Aktifkan cache baharu
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            );
        })
    );

    self.clients.claim();
});

// Urus permintaan halaman dan fail
self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // Abaikan permintaan daripada laman luar
    if (url.origin !== self.location.origin) return;

    // Halaman HTML: cuba internet dahulu
    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request)
                .then(response => {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(request, copy);
                    });
                    return response;
                })
                .catch(async () => {
                    return await caches.match(request) ||
                           await caches.match("./home.html") ||
                           await caches.match("./index.html");
                })
        );
        return;
    }

    // Fail CSS, JavaScript, gambar dan font
    if (["style", "script", "image", "font"].includes(request.destination)) {
        event.respondWith(
            caches.match(request).then(cached => {
                if (cached) return cached;

                return fetch(request).then(response => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then(cache => {
                            cache.put(request, copy);
                        });
                    }
                    return response;
                });
            })
        );
    }
});
