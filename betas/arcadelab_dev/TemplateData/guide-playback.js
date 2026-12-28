// The host can be selected entirely from a phone. Unity's detached video
// waits for a local gesture if autoplay with sound is denied. In this player
// only, let the guide start silently until the host enables sound.
(function () {
  const play = HTMLVideoElement.prototype.play;
  const guide = /\/StreamingAssets\/HomeRun-Play-Along\.mp4(?:[?#].*)?$/;
  HTMLVideoElement.prototype.play = function () {
    const tutorial = window.arcadeTutorials && Array.from(window.arcadeTutorials.values()).some(item => item.source === this.src);
    if ((!guide.test(this.src) && !tutorial) || this.muted) return play.call(this);
    const movie = this;
    const src = movie.src;
    function silent() {
      movie.muted = true;
      const sound = document.getElementById("unity-sound-button");
      function clear() {
        sound?.removeEventListener("click", enable);
        movie.removeEventListener("emptied", clear);
        movie.removeEventListener("ended", clear);
        movie.removeEventListener("pause", clear);
      }
      function enable() {
        if (movie.src === src) movie.muted = false;
        clear();
      }
      sound?.addEventListener("click", enable);
      movie.addEventListener("emptied", clear);
      movie.addEventListener("ended", clear);
      movie.addEventListener("pause", clear);
      return play.call(movie).catch(error => { clear(); throw error; });
    }
    if (navigator.userActivation?.hasBeenActive === false) return silent();
    return play.call(movie).catch(error => {
      if (error.name === "NotAllowedError" && movie.src === src) return silent();
      throw error;
    });
  };
})();
