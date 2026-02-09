/* Valentine interaction script - vanilla JS */
(function(){
  const YOUTUBE_URL = 'https://www.youtube.com/watch?v=_e9yMqmXWo0'; // change as desired

  const catImg = document.getElementById('catImg');
  const yesBtn = document.getElementById('yesBtn');
  const noBtn = document.getElementById('noBtn');
  const buttonsWrap = document.getElementById('buttons');
  const progressWrap = document.getElementById('progressWrap');
  const progressBar = document.getElementById('progressBar');
  const statusText = document.getElementById('statusText');
  const resultMsg = document.getElementById('resultMsg');
  const heartsBg = document.getElementById('hearts-bg');
  const confettiCanvas = document.getElementById('confetti-canvas');

  // sequence (initial 'no' is already shown in the markup)
  const noTexts = [
    'are you sure?',
    'think again',
    'really?',
    'come on...',
    'please?',
    'one more time'
  ];

  // Use the GIF URLs you provided (some are hosted on Tenor/Giphy/etc.)
  const neutralGif = 'https://media.tenor.com/gD1awOKldpcAAAAM/nanobombs-cat.gif'; // will you be my valentine (user provided)
  // final success image (used when Yes completes)
  const finalSuccessGif = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRMBqHN5uFvNQ0ptMy4rncui1YY46pZRQKGpQ&s';
  const noToCat = [
    'https://media.tenor.com/Qc7sPmCia6kAAAAM/cat-stare.gif', // are you sure?
    'https://media.tenor.com/_WZy7E7hoTcAAAAM/cat-smile.gif', // think again
    'https://media.tenor.com/d1HGFEfB7F4AAAAM/cat-thinking.gif', // really
    'https://media.tenor.com/8jO_fGUBC_EAAAAM/come-on-ethereum.gif', // come on
    'https://media1.giphy.com/media/v1.Y2lkPTZjMDliOTUyN2JnYjVnNmFvdTk4d3B5aGIzZXBnM2NyYzFtOXNqbmFtM3U4bjdkdiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/YZOsKxJfmvzG0/200.gif', // please
    'https://media.tenor.com/93SJNU5LD8EAAAAM/funny-face-cute.gif', // one more time
    'https://media.tenor.com/oG-R5HsLNCYAAAAM/freaky-cat-cat-freaky.gif' // final: "I'll take that as a yes."
  ];

  // Simple preload for selected GIFs (neutral + noToCat). Keep it minimal.
  function preload(url){
    try{ const img = new Image(); img.src = url; }catch(e){}
  }
  preload(neutralGif);
  noToCat.forEach(preload);

  // Set initial image to neutral GIF immediately (browser will display when ready).
  catImg.src = neutralGif;

  let noCount = 0;
  const maxNo = noTexts.length + 1; // +1 for the final "i'll take that as a yes."
  let noLocked = false;

  function sentenceCase(str){
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  // ensure initial displayed casing follows sentence case
  noBtn.textContent = sentenceCase(noBtn.textContent.trim());

  // Ensure no button is fixed-position so it can move anywhere in viewport
  noBtn.style.position = 'fixed';
  // initialize next to the Yes button
  positionNoNextToYes();

  function positionNoNextToYes(){
    const yRect = yesBtn.getBoundingClientRect();
    const spacing = 8;
    // center-align the No button below the Yes button
    let left = yRect.left + (yRect.width - noBtn.offsetWidth) / 2;
    let top = yRect.bottom + spacing;
    // clamp to viewport
    left = Math.min(Math.max(8, left), window.innerWidth - noBtn.offsetWidth - 8);
    top = Math.min(Math.max(8, top), window.innerHeight - noBtn.offsetHeight - 8);
    noBtn.style.left = `${Math.round(left)}px`;
    noBtn.style.top = `${Math.round(top)}px`;
  }

  function moveNoButtonRandom(){
    const margin = 12;
    const bw = noBtn.offsetWidth;
    const bh = noBtn.offsetHeight;
    const maxX = Math.max(margin, window.innerWidth - bw - margin);
    const maxY = Math.max(margin, window.innerHeight - bh - margin);
    // slow movement: pick a point near center or edges but not too extreme
    const pad = 40;
    const minX = margin + pad;
    const minY = margin + pad;
    const x = Math.floor(Math.random() * (Math.max(minX, maxX) - minX)) + minX;
    const y = Math.floor(Math.random() * (Math.max(minY, maxY) - minY)) + minY;
    noBtn.style.left = `${x}px`;
    noBtn.style.top = `${y}px`;
  }

  function handleNoInteraction(e){
    if (noLocked) return;
    if (e) e.preventDefault && e.preventDefault();
    noCount++;

    if (noCount <= noTexts.length){
      const txt = noTexts[noCount-1];
      noBtn.textContent = sentenceCase(txt);
      // update cat image to match the phrase
      if (noToCat[noCount-1]) catImg.src = noToCat[noCount-1];
      // move it smoothly
      moveNoButtonRandom();
      return;
    }

    // final interaction: show final phrase then auto-hold yes (with delay)
    if (noCount === maxNo){
      noLocked = true;
      const finalTxt = "i'll take that as a yes.";
      noBtn.textContent = sentenceCase(finalTxt);
      // update cat to the final GIF (use the last entry from noToCat if available)
      const finalGif = noToCat[noToCat.length - 1] || neutralGif;
      catImg.src = finalGif;

      // Wait 3.5 seconds so user can read the final text before fading
      const visibleDelay = 2000;
      setTimeout(()=>{
        // start fade; after fade transition finishes, start auto-hold
        function onFadeEnd(ev){
          if (ev.propertyName && ev.propertyName !== 'opacity') return;
          noBtn.removeEventListener('transitionend', onFadeEnd);
          startAutoHold();
        }
        requestAnimationFrame(()=>{
          noBtn.classList.add('fade-out');
          noBtn.addEventListener('transitionend', onFadeEnd);
        });
      }, visibleDelay);
    }
  }

  // Desktop hover
  noBtn.addEventListener('mouseenter', handleNoInteraction);
  // Touch support
  noBtn.addEventListener('touchstart', function(e){ handleNoInteraction(e); }, {passive:false});

  // YES button press-and-hold
  let holdStart = 0;
  let holdProgress = 0;
  const holdDuration = 2000; // ms to complete
  let rafId = null;
  let isHolding = false;

  function updateProgress(){
    const now = performance.now();
    const elapsed = now - holdStart;
    holdProgress = Math.min(1, elapsed / holdDuration);
    progressBar.style.width = `${holdProgress*100}%`;
    // status text
    if (holdProgress < 0.3) statusText.textContent = 'Processing...';
    else if (holdProgress < 0.75) statusText.textContent = 'Almost there...';
    else if (holdProgress < 1) statusText.textContent = 'So close...';
    else statusText.textContent = 'Done!';

    if (holdProgress >= 1){
      cancelAnimationFrame(rafId);
      isHolding = false;
      onHoldComplete();
      return;
    }
    rafId = requestAnimationFrame(updateProgress);
  }

  function startHold(e){
    e.preventDefault && e.preventDefault();
    if (noBtn.classList.contains('fade-out')){
      // allow pressing yes after no fades
    }
    progressWrap.setAttribute('aria-hidden','false');
    holdStart = performance.now();
    isHolding = true;
    rafId = requestAnimationFrame(updateProgress);
  }

  function cancelHold(){
    if (!isHolding) return;
    isHolding = false;
    cancelAnimationFrame(rafId);
    // reset
    holdProgress = 0;
    progressBar.style.width = '0%';
    statusText.textContent = 'Press and hold to confirm';
    progressWrap.setAttribute('aria-hidden','true');
  }

  function onHoldComplete(){
    // finalize success
    progressBar.style.width = '100%';
    statusText.textContent = 'Confirmed!';
    setTimeout(()=>{
      triggerYesComplete();
    }, 350);
  }

  // pointer events for yes button
  yesBtn.addEventListener('pointerdown', startHold);
  window.addEventListener('pointerup', function(){
    if (isHolding) cancelHold();
  });
  // touchcancel/mouseout
  yesBtn.addEventListener('pointerleave', function(){ if (isHolding) cancelHold(); });

  // Automatic hold when No sequence completes
  function startAutoHold(){
    // run a slightly slower automatic progress
    progressWrap.setAttribute('aria-hidden','false');
    progressBar.style.width = '0%';
    const duration = 2500; // ms
    const start = performance.now();
    function step(now){
      const t = Math.min(1, (now - start)/duration);
      progressBar.style.width = `${Math.round(t*100)}%`;
      if (t < 0.10) statusText.textContent = 'Preparing...';
      else if (t < 0.40) statusText.textContent = 'Processing your answer...';
      else if (t < 0.70) statusText.textContent = 'Almost there...';
      else if (t < 0.95) statusText.textContent = 'Finalizing...';
      else statusText.textContent = 'Confirmed!';

      if (t < 1) requestAnimationFrame(step);
      else {
        setTimeout(()=>{ triggerYesComplete(); }, 350);
      }
    }
    requestAnimationFrame(step);
  }

  function triggerYesComplete(){
    // change main question text and final image
    const q = document.querySelector('.question');
    if (q) q.textContent = 'You are my valentine, Krizia!';
    catImg.src = finalSuccessGif;

    // replace buttons with final button
    buttonsWrap.innerHTML = '';
    const doneBtn = document.createElement('button');
    doneBtn.className = 'btn yes';
    doneBtn.style.width = '220px';
    doneBtn.textContent = 'Click here';
    doneBtn.addEventListener('click', ()=>{
      window.location.href = YOUTUBE_URL;
    });
    buttonsWrap.appendChild(doneBtn);
    // final cat image
    catImg.src = finalSuccessGif;
    // confetti + hearts
    startConfetti();
    spawnHeartsBurst();
  }

  // Confetti implementation (simple)
  function startConfetti(){
    const canvas = confettiCanvas;
    const ctx = canvas.getContext('2d');
    let w = canvas.width = window.innerWidth;
    let h = canvas.height = window.innerHeight;
    // favor warmer/pink tones and increase heart prevalence
    const colors = ['#FF6B9A','#FF9DB1','#FFD1DC','#FFB3C6','#FF7AA2','#FFCEE6','#FFD93D','#E58AA8'];
    const particles = [];
    // increase overall particle count for a fuller burst
    const count = Math.floor(Math.max(120, w/4));
    for (let i=0;i<count;i++){
      const size = Math.random()*14+6;
      // bias shapes toward hearts (about 50%)
      const r = Math.random();
      const shape = (r > 0.5) ? 'heart' : (r > 0.25 ? 'rect' : 'circle');
      particles.push({
        x: Math.random()*w,
        y: Math.random()*-h,
        vx: (Math.random()-0.5)*6,
        vy: Math.random()*4+1.5,
        size,
        color: colors[Math.floor(Math.random()*colors.length)],
        rot: Math.random()*360,
        shape
      });
    }
    // add a set of larger, slower hearts to emphasize the heart theme
    const bigHearts = Math.min(24, Math.floor(w/120));
    for (let j=0;j<bigHearts;j++){
      particles.push({
        x: Math.random()*w,
        y: Math.random()*-h - (Math.random()*h*0.5),
        vx: (Math.random()-0.5)*3,
        vy: Math.random()*2+0.6,
        size: 18 + Math.random()*20,
        color: colors[Math.floor(Math.random()*colors.length)],
        rot: Math.random()*360,
        shape: 'heart'
      });
    }
    let running = true;
    function resize(){ w=canvas.width=window.innerWidth; h=canvas.height=window.innerHeight; }
    window.addEventListener('resize', resize);
    function draw(){
      if (!running) return;
      ctx.clearRect(0,0,w,h);
      for (let p of particles){
        p.x += p.vx; p.y += p.vy; p.vy += 0.02;
        p.rot += p.vx*0.05;
        ctx.save();
        ctx.translate(p.x,p.y);
        ctx.rotate(p.rot*0.02);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*0.6);
        else if (p.shape === 'heart'){
          drawHeart(ctx, p.size/1.6);
        } else ctx.beginPath(), ctx.arc(0,0,p.size/2,0,Math.PI*2), ctx.fill();
        ctx.restore();
        if (p.y > h + 40){ p.y = -10; p.x = Math.random()*w; }
      }
      requestAnimationFrame(draw);
    }
    draw();
    // stop after 7s
    setTimeout(()=>{ running=false; ctx.clearRect(0,0,w,h); }, 7000);
  }

  function drawHeart(ctx, size){
    // draw a simple heart centered at 0,0 using bezier curves
    const s = size;
    ctx.beginPath();
    ctx.moveTo(0, -s/2);
    ctx.bezierCurveTo(s/2, -s, s, -s/6, 0, s/2);
    ctx.bezierCurveTo(-s, -s/6, -s/2, -s, 0, -s/2);
    ctx.closePath();
    ctx.fill();
  }

  // Hearts spawn
  function spawnHeartsBurst(){
    const amount = 18;
    for (let i=0;i<amount;i++){
      const el = document.createElement('div');
      el.className = 'heart';
      const startX = Math.random()*window.innerWidth;
      const startY = window.innerHeight + 20;
      el.style.left = `${startX}px`;
      el.style.top = `${startY}px`;
      const dur = 3000 + Math.random()*2600;
      const drift = (Math.random()*140-70).toFixed(1) + 'px';
      const beat = 700 + Math.random()*600;
      el.style.setProperty('--dur', `${dur}ms`);
      el.style.setProperty('--drift', drift);
      el.style.setProperty('--beat', `${Math.round(beat)}ms`);
      el.style.background = `linear-gradient(180deg, ${randomColor()}, ${randomColor(0.6)})`;
      el.style.borderRadius = `${8 + Math.random()*10}px`;
      el.style.width = `${10 + Math.random()*18}px`;
      el.style.height = `${10 + Math.random()*18}px`;
      heartsBg.appendChild(el);
      // remove after animation
      (function(node, d){ setTimeout(()=>{ node.remove(); }, d+80); })(el, dur);
    }
  }

  function randomColor(alpha){
    const cols = ['#FF6B9A','#FF9DB1','#FFD1DC','#FFB3C6','#FF7AA2','#FFCEE6'];
    const c = cols[Math.floor(Math.random()*cols.length)];
    if (alpha) return hexToRgba(c, alpha);
    return c;
  }

  function hexToRgba(hex, a){
    const h = hex.replace('#','');
    const r = parseInt(h.substring(0,2),16);
    const g = parseInt(h.substring(2,4),16);
    const b = parseInt(h.substring(4,6),16);
    return `rgba(${r},${g},${b},${a})`;
  }

  // Wire up initial accessibility and resize
  window.addEventListener('resize', ()=>{
    // if user hasn't interacted with No yet, keep it next to Yes
    if (noCount === 0) positionNoNextToYes();
  });

  // Allow clicking the result message area to reset maybe
  resultMsg.addEventListener('click', ()=>{
    // noop for now
  });

})();
