(function () {
  if (window.TTPlayerMode || window.top !== window) return;
  const key = "tuberush-player-resume";
  const valid = mode => mode === "standard" || mode === "media3";
  const apply = mode => window.h5vcc.settings.set("TubeRush.PlayerMode", mode === "media3" ? 1 : 0);
  const id = () => location.hash.startsWith("#/watch?")
    && new URLSearchParams(location.hash.slice(8)).get("v");
  const warn = error => console.warn("TubeRush player", error);
  try {
    const mode = JSON.parse(localStorage.getItem("ytaf-configuration") || "{}").tubeRushPlayer;
    if (valid(mode)) apply(mode).catch(warn);
    const pending = sessionStorage.getItem(key);
    if (pending) {
      sessionStorage.removeItem(key);
      const resume = JSON.parse(pending);
      if (resume.expires > Date.now() && (!id() || resume.id === id())) {
        // Media3 may start a second time when the initial 4K format replaces
        // the seek buffer. Guard that short transition, never a viewer action.
        let guardUntil = 0, corrected = false;
        const events = ["keydown", "pointerdown", "touchstart"];
        const stop = () => {
          document.removeEventListener("timeupdate", restore, true);
          document.removeEventListener("playing", restore, true);
          events.forEach(event => window.removeEventListener?.(event, stop, true));
        };
        const restore = event => {
          const video = event.target;
          if (Date.now() >= (guardUntil || resume.expires) || (id() && id() !== resume.id)) {
            stop();
            return;
          }
          if (video.tagName !== "VIDEO" || !video.videoWidth || video.paused ||
              video.seeking || video.readyState < 3 || id() !== resume.id ||
              (!guardUntil && video.currentTime <= resume.start + 0.1)) return;
          if (!guardUntil) {
            guardUntil = Math.min(resume.expires, Date.now() + 5000);
            window.setTimeout?.(stop, 5000);
          }
          const player = document.querySelector(".html5-video-player");
          if (player?.pauseVideo) player.pauseVideo();
          if (!video.paused) video.pause();
          if (!corrected && Number.isFinite(resume.position) &&
              Math.abs(video.currentTime - resume.position) > 0.5) {
            corrected = true;
            video.currentTime = resume.position;
          }
        };
        events.forEach(event => window.addEventListener?.(event, stop, true));
        document.addEventListener("playing", restore, true);
        document.addEventListener("timeupdate", restore, true);
        window.setTimeout?.(stop, Math.max(0, resume.expires - Date.now()));
      }
    }
  } catch (error) { warn(error); }

  window.TTPlayerMode = {
    async change(mode, save) {
      if (!valid(mode)) return;
      try {
        await apply(mode);
        save();
        const video = document.querySelector("video");
        if (!id() || !video || video.ended) return;
        const player = document.querySelector(".html5-video-player");
        const live = player?.getVideoData?.().isLive || player?.getVideoStats?.().live
          || !Number.isFinite(video.duration);
        const params = new URLSearchParams(location.hash.slice(8));
        params.delete("t");
        params.delete("start");
        if (!live && video.currentTime > 0) params.set("t", Math.floor(video.currentTime) + "s");
        if (video.paused && !live) {
          sessionStorage.setItem(key, JSON.stringify({ id: id(), start: Math.floor(video.currentTime), position: video.currentTime, expires: Date.now() + 60000 }));
        }
        history.replaceState(history.state, "", "#/watch?" + params);
        location.reload();
      } catch (error) { warn(error); }
    }
  };
})();
