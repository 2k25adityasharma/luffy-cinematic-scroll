(() => {
  const frameFiles = Array.from({ length: 240 }, (_, index) =>
    `assets/frames-latest/ezgif-frame-${String(index + 1).padStart(3, '0')}.jpg`
  );
  const canvas = document.querySelector('#frameCanvas');
  const context = canvas.getContext('2d', { alpha: false });
  const hero = document.querySelector('.hero-scroll');
  const loader = document.querySelector('#loader');
  const loaderBar = document.querySelector('#loaderBar');
  const copies = [...document.querySelectorAll('[data-copy]')];
  const chapters = [...document.querySelectorAll('.chapter')];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const images = new Array(frameFiles.length);
  let loaded = 0, renderedFrame = -1, targetProgress = 0, raf = 0, lastStage = -1;

  function fitCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    renderedFrame = -1;
    drawFrame(Math.round(targetProgress * (images.length - 1)));
  }

  function drawFrame(index) {
    const image = images[index] || images.find(Boolean);
    if (!image || !image.complete || !image.naturalWidth || index === renderedFrame) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale, drawHeight = image.naturalHeight * scale;
    context.fillStyle = '#001525';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
    renderedFrame = index;
  }

  function updateCopy(progress) {
    const stage = progress < .30 ? 0 : progress < .65 ? 1 : 2;
    if (stage !== lastStage) {
      chapters.forEach((chapter, index) => chapter.classList.toggle('is-active', index === stage));
      lastStage = stage;
    }
    const visibility = [
      Math.max(0, Math.min(1, (0.34 - progress) / .10)),
      Math.max(0, 1 - Math.abs(progress - .475) / .18),
      Math.max(0, Math.min(1, (progress - .60) / .12))
    ];
    copies.forEach((copy, index) => {
      const amount = visibility[index];
      copy.style.opacity = amount;
      copy.style.transform = `translateY(${(1 - amount) * (index === 0 ? -22 : 22)}px) scale(${.98 + amount * .02})`;
      copy.style.filter = `blur(${(1 - amount) * 5}px)`;
    });
  }

  function render() {
    raf = 0;
    const frame = reduceMotion ? 0 : Math.round(targetProgress * (images.length - 1));
    drawFrame(frame);
    updateCopy(targetProgress);
  }

  function schedule() { if (!raf) raf = requestAnimationFrame(render); }
  function readScroll() {
    const start = hero.offsetTop;
    const distance = Math.max(1, hero.offsetHeight - innerHeight);
    targetProgress = Math.min(1, Math.max(0, (scrollY - start) / distance));
    schedule();
  }

  function loadFrame(index) {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      loaded += 1;
      loaderBar.style.width = `${Math.max(8, loaded / images.length * 100)}%`;
      if (index === 0) { fitCanvas(); loader.classList.add('is-hidden'); }
      schedule();
    };
    image.onerror = () => console.warn(`Unable to load frame: ${frameFiles[index]}`);
    image.src = frameFiles[index];
    images[index] = image;
  }

  function preload() {
    loadFrame(0);
    // Initial frames are requested first; the rest follow without blocking first paint.
    [1, 2, 3, 4, 5, 6, 7].forEach(loadFrame);
    const enqueueRest = () => frameFiles.forEach((_, index) => { if (!images[index]) loadFrame(index); });
    if ('requestIdleCallback' in window) requestIdleCallback(enqueueRest, { timeout: 900 });
    else setTimeout(enqueueRest, 120);
  }

  chapters.forEach(button => button.addEventListener('click', () => {
    const destination = hero.offsetTop + Number(button.dataset.progress) * (hero.offsetHeight - innerHeight);
    window.scrollTo({ top: destination, behavior: reduceMotion ? 'auto' : 'smooth' });
  }));
  addEventListener('scroll', readScroll, { passive: true });
  addEventListener('resize', () => { fitCanvas(); readScroll(); }, { passive: true });
  const observer = new IntersectionObserver((entries) => entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('active');
  }), { threshold: .1 });
  document.querySelectorAll('.reveal-up').forEach(element => observer.observe(element));
  preload(); readScroll();
})();
