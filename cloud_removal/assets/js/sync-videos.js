/* Synchronizes and lazy-loads side-by-side time-series videos */
(function () {
  "use strict";

  var groups = document.querySelectorAll("[data-sync-videos]");
  if (!groups.length) return;

  var reducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  groups.forEach(function (group) {
    var videos = Array.prototype.slice.call(group.querySelectorAll("video"));
    if (!videos.length) return;

    if (reducedMotion) {
      videos.forEach(function (v) {
        v.controls = true;
      });
      return;
    }

    var loaded = false;
    var active = false;

    function playSynced() {
      if (!active) return;
      var ready = videos.every(function (v) {
        return v.readyState >= 2;
      });
      if (!ready) return;
      if (videos.every(function (v) { return !v.paused; })) return;

      videos.forEach(function (v) {
        try {
          v.currentTime = 0;
        } catch (e) {}
      });
      videos.forEach(function (v) {
        var p = v.play();
        if (p && typeof p.catch === "function") {
          p.catch(function () {});
        }
      });
    }

    function startGroup() {
      active = true;
      if (!loaded) {
        loaded = true;
        videos.forEach(function (v) {
          v.addEventListener("loadeddata", playSynced, { once: true });
          v.addEventListener("canplay", playSynced, { once: true });
          v.preload = "auto";
          v.load();
        });
      }
      playSynced();
    }

    function pauseGroup() {
      active = false;
      videos.forEach(function (v) {
        v.pause();
      });
    }

    // Keep follower videos aligned with the lead video if background tab throttling introduces drift
    videos[0].addEventListener("timeupdate", function () {
      if (!active) return;
      var t = videos[0].currentTime;
      for (var i = 1; i < videos.length; i++) {
        if (!videos[i].paused && Math.abs(videos[i].currentTime - t) > 0.35) {
          try {
            videos[i].currentTime = t;
          } catch (e) {}
        }
      }
    });

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              startGroup();
            } else {
              pauseGroup();
            }
          });
        },
        { rootMargin: "250px 0px" }
      );
      observer.observe(group);
    } else {
      startGroup();
    }
  });
})();
