// Keep the chosen render resolution independent of the CSS-fitted laptop/TV frame.
window.ArcadeLabResolution = function (canvas, selector) {
  const sizes = {720:[1280,720],1080:[1920,1080],1440:[2560,1440],2160:[3840,2160]};
  function apply() {
    const [width,height] = sizes[selector.value] || sizes[1080];
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  }
  selector.addEventListener('change',apply);
  window.addEventListener('resize',()=>requestAnimationFrame(apply));
  document.addEventListener('fullscreenchange',()=>requestAnimationFrame(apply));
  apply();
};
