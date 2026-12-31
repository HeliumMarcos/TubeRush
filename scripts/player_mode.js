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
        const restore = event => {
          const video = event.target;
          if (resume.expires <= Date.now() || (id() && id() !== resume.id)) {
            document.removeEventListener("timeupdate", restore, true);
            return;
          }
          // Cobalt may fire playing during the initial seek, before YouTube
          // has completed autoplay. Wait for the clock to actually advance.
          if (video.tagName !== "VIDEO" || !video.videoWidth || video.paused ||
              video.seeking || video.readyState < 3 || id() !== resume.id ||
              video.currentTime <= resume.start + 0.1) return;
          document.removeEventListener("timeupdate", restore, true);
          const player = document.querySelector(".html5-video-player");
          if (player?.pauseVideo) player.pauseVideo();
          else video.pause();
        };
        document.addEventListener("timeupdate", restore, true);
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
          sessionStorage.setItem(key, JSON.stringify({ id: id(), start: Math.floor(video.currentTime), expires: Date.now() + 60000 }));
        }
        history.replaceState(history.state, "", "#/watch?" + params);
        location.reload();
      } catch (error) { warn(error); }
    }
  };
})();
