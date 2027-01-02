// Light positions in the station illustration, normalized to 1000 px wide.
const station = {
  width: 1000, height: 400, star: [856,24],
  lights: [[850,62],[862,57],[840,72],[872,73],[844,93],[871,89],[881,112],
    [873,133],[849,125],[838,115],[869,145],[858,101],[880,138],[859,149],
    [848,84],[828,112],[852,49],[866,72],[873,111],[419,83],[182,40],[57,70]],
  lanterns: [[892,203],[918,190],[975,173],[855,211]],
  bursts: [[648,43,36],[694,22,26],[672,52,22]]
};

// Reuse soft light sprites rather than constructing gradients for each snowflake.
function sprite(color, core) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const brush = tile.getContext('2d');
  const paint = brush.createRadialGradient(32,32,0,32,32,32);
  paint.addColorStop(0, '#fffce9');
  paint.addColorStop(core, color + 'e0');
  paint.addColorStop((1 + core) / 2, color + '45');
  paint.addColorStop(1, color + '00');
  brush.fillStyle = paint;
  brush.fillRect(0,0,64,64);
  return tile;
}

// The tree and fireworks stay aligned with the illustration. They share the
// snowfall's clock but need no drawing work when the header is off screen.
function platform(canvas, gold, ice) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const ruby = sprite('#ff4522', .07);
  const phone = matchMedia('(max-width:760px)');
  let art, scale, left, top, width, height, time, visible = false;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density,0,0,density,0,0);
    // Match background-size: cover and the focal point in new-year.css.
    art = station;
    const style = getComputedStyle(canvas);
    const fraction = Number(style.getPropertyValue('--station-height')) || (phone.matches ? .64 : 1);
    const focus = Number(style.getPropertyValue('--station-position')) || (phone.matches ? .88 : .7);
    scale = Math.max(width / art.width, height * fraction / art.height);
    left = (width - art.width * scale) * focus;
    top = 0;
  }

  function glow(tile, x, y, radius, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(tile, x-radius, y-radius, radius*2, radius*2);
  }

  function illumination() {
    const [x,y] = art.star;
    const pulse = .5 + .5 * Math.sin(time * 1.8);
    glow(gold, x,y, 32 + 11 * pulse, .48 + .38 * pulse);
    glow(ice, x,y, 5, .95);
    for (const lamp of [726, 817]) {
      glow(gold, lamp, 231, 30 + pulse * 12, .32 + .3 * pulse);
      glow(gold, lamp, 353, 16, .08 + .19 * pulse);
    }
    // Thin diffraction rays at the crown of the tree.
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(.1 * Math.sin(time));
    ctx.globalAlpha = .35 + .45 * pulse;
    ctx.fillStyle = '#fff6c1';
    for (let i=0; i<4; i++) {
      ctx.rotate(Math.PI/2);
      ctx.beginPath();
      ctx.moveTo(-1.3,0);
      ctx.lineTo(0,18 + 10 * pulse);
      ctx.lineTo(1.3,0);
      ctx.fill();
    }
    ctx.restore();
    art.lights.forEach(([lx,ly],i) => {
      const lit = (.5 + .5 * Math.sin(time * (1.7 + i%3 * .32) - i * .79)) ** 2;
      glow(i%4 ? gold : ruby, lx,ly, 8 + 11 * lit, .25 + .68 * lit);
      glow(ice, lx,ly, 2.3, .25 + .72 * lit);
    });
    art.lanterns.forEach(([lx,ly],i) => {
      glow(ruby, lx,ly, 25, .48 + .22 * Math.sin(time * 1.6 + i));
    });
  }

  // Spark trails expand against air resistance, then fall and fade above the station.
  function fireworks() {
    const cycle = (time + .5) % 12;
    art.bursts.forEach(([x,y,radius],index) => {
      const age = cycle - index * 3.6;
      if (age < 0 || age > 2.6) return;
      const light = Math.min(1, age * 5) * (1 - age/2.6);
      glow(gold, x,y, 10 + age * 8, light * .38);
      for (let i=0; i<40; i++) {
        const angle = i * 2.4 + index;
        const vx = Math.cos(angle) * radius * (.55 + i%7 * .085);
        const vy = Math.sin(angle) * radius * (.55 + i%7 * .085);
        for (let j=0; j<4; j++) {
          const t = Math.max(0,age - .075 * j);
          const distance = 1 - Math.exp(-1.55 * t);
          glow(gold, x + vx*distance, y + vy*distance + 4*t*t, j ? 1.35 : 2.45, light * (1 - j*.24));
        }
      }
    });
  }

  function draw(elapsed) {
    if (!visible || !width || !height) return;
    time = elapsed;
    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.translate(left,top);
    ctx.scale(scale,scale);
    ctx.globalCompositeOperation = 'lighter';
    illumination();
    fireworks();
    ctx.restore();
  }

  const onscreen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  onscreen.observe(canvas);
  function stop() {
    onscreen.disconnect();
    sizes.disconnect();
    ctx.clearRect(0,0,width,height);
  }
  return {draw, stop};
}

// Draw each six-armed crystal and four-point lantern glint once at high resolution.
function sparkle(crystal) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const brush = tile.getContext('2d');
  brush.translate(32,32);
  brush.lineCap = 'round';
  brush.lineWidth = 3.2;
  brush.strokeStyle = '#e0f6ff';
  brush.fillStyle = '#ffefbf';
  brush.beginPath();
  const rays = crystal ? 6 : 4;
  for (let i=0; i<rays; i++) {
    brush.rotate(Math.PI*2/rays);
    brush.moveTo(0,0);
    if (crystal) {
      brush.lineTo(0,-29);
      for (const side of [-1,1]) {
        brush.moveTo(0,-15);
        brush.lineTo(side*8,-22);
        brush.moveTo(0,-6);
        brush.lineTo(side*5,-9);
      }
    } else {
      brush.lineTo(-4,-4);
      brush.quadraticCurveTo(0,-10,0,-31);
      brush.quadraticCurveTo(0,-10,4,-4);
    }
  }
  if (crystal) brush.stroke();
  else brush.fill();
  return tile;
}

export function startWinter() {
  const sky = document.createElement('canvas');
  const ctx = sky.getContext('2d');
  if (!ctx) return;
  sky.className = 'ny-snowfall';
  sky.setAttribute('aria-hidden', 'true');
  // Stay out of the layout even if the seasonal stylesheet is still loading.
  sky.style.position = 'fixed';
  sky.style.pointerEvents = 'none';
  document.body.append(sky);

  const gold = sprite('#ffad43', .1);
  const ice = sprite('#d6efff', .43);
  const haze = sprite('#b1dfff', .04);
  const crystal = sparkle(true);
  const glint = sparkle(false);
  const snow = [];
  let scene, width, height, frame, last = 0, time = 0;

  function resize() {
    width = sky.clientWidth;
    height = sky.clientHeight;
    if (!width || !height) return;
    // Limit pixel fill on high-DPI phones and large monitors. Store positions as
    // fractions so the Android address bar changing height never resets a storm.
    const density = Math.min(1.5, devicePixelRatio || 1, Math.sqrt(1900000/(width*height)));
    sky.width = Math.round(width*density);
    sky.height = Math.round(height*density);
    ctx.setTransform(density,0,0,density,0,0);
    const count = Math.min(360, Math.ceil(width*height/2200));
    if (snow.length > count) snow.length = count;
    while (snow.length < count) {
      snow.push({
        x: Math.random(), y: Math.random(), vx:0, vy:0, depth: Math.random(),
        phase: Math.random()*Math.PI*2, crystal: snow.length%24 === 0
      });
    }
  }

  function paint(tile, x, y, radius, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(tile, x-radius, y-radius, radius*2, radius*2);
  }

  // Apply one wake per frame, even when a stylus reports hundreds of samples.
  // Distances and velocities are in CSS pixels, independent of canvas density.
  const powder = [];
  let cursor, pending, slot = 0, carry = 0, activeUntil = 0;
  function scatter(x, y, angle, speed, tap) {
    // Recycle the oldest slots during a long sweep or repeated taps.
    const p = powder[slot] ??= {};
    p.kind = slot % 9 === 0 ? crystal : slot % 7 === 0 ? glint : ice;
    slot = (slot + 1) % 90;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed - (tap ? 42 : 12);
    p.phase = angle;
    p.spin = (Math.random() - .5) * 7;
    p.size = p.kind === ice ? 1.6 + Math.random()*2.2 : 6 + Math.random()*5;
    p.age = 0;
    p.life = (tap ? .76 : .52) + Math.random()*.42;
  }

  function gust(x, y, dx, dy, dt, tap) {
    const length = Math.hypot(dx, dy);
    const strength = tap ? 1 : Math.min(1, length / (dt * 990));
    const radius = tap ? 124 : 56 + strength*52;
    const ux = tap ? 0 : dx/length, uy = tap ? 0 : dy/length;
    // Use the nearest point on the stroke so a quick swipe leaves no gaps.
    for (const flake of snow) {
      const fx = flake.x*(width+28) - 14 - x;
      const fy = flake.y*(height+28) - 14 - y;
      const along = Math.max(0, Math.min(length, fx*ux + fy*uy));
      const rx = fx - ux*along, ry = fy - uy*along;
      const squared = rx*rx + ry*ry;
      if (squared >= radius*radius) continue;
      const distance = Math.sqrt(squared) || 1;
      const weight = (1 - distance/radius) * (.55 + .45*flake.depth);
      // The leading edge carries snow forward, the sides part around the finger.
      const impulse = weight * (tap ? 490 : Math.min(1,length/28)*(90 + 160*strength));
      const drift = tap ? 0 : impulse*.78;
      flake.vx += rx/distance*impulse + ux*drift;
      flake.vy += ry/distance*impulse + uy*drift;
      const limit = Math.max(1, Math.hypot(flake.vx, flake.vy)/490);
      flake.vx /= limit;
      flake.vy /= limit;
    }
    if (tap) {
      const offset = Math.random()*Math.PI;
      for (let i=0; i<42; i++) {
        const angle = offset + i*2.4;
        scatter(x, y, angle, 95 + Math.random()*330, true);
      }
    } else {
      const angle = Math.atan2(dy, dx);
      const step = Math.max(6, length/12);
      for (; carry < length; carry += step) {
        const curl = (slot%2 ? 1 : -1) * (.48 + Math.random()*.95);
        scatter(x + ux*carry, y + uy*carry, angle + curl, 55 + strength*(70 + Math.random()*125), false);
      }
      carry -= length;
    }
  }

  function wake(dt) {
    if (!pending) return;
    const {x, y} = pending;
    const dx = x - cursor.x, dy = y - cursor.y;
    if (dx*dx + dy*dy >= 1) {
      gust(cursor.x, cursor.y, dx, dy, dt, false);
      cursor = pending.wheel ? null : pending;
    }
    pending = null;
  }

  function drawPowder(dt) {
    const damping = Math.exp(-3.7*dt);
    for (const p of powder) {
      if (p.age >= p.life) continue;
      p.age += dt;
      const fade = Math.max(0, 1 - p.age/p.life);
      const angle = p.phase + p.spin*p.age;
      p.x += p.vx*dt + Math.sin(angle)*13*dt;
      p.y += p.vy*dt;
      p.vx *= damping;
      p.vy = p.vy*damping + 155*dt;
      const size = p.size*(.6 + .4*fade);
      if (p.kind === ice) {
        paint(ice,p.x,p.y,size,fade*.9);
      } else {
        ctx.save();
        ctx.translate(p.x,p.y);
        ctx.rotate(angle);
        const light = fade*(.78 + .22*Math.cos(angle*3));
        paint(p.kind === glint ? gold : haze,0,0,size*2.6,.5*light);
        paint(p.kind,0,0,size,light);
        ctx.restore();
      }
    }
  }

  function resetPointer() {
    pending = cursor = null;
    carry = 0;
  }
  function input(event) {
    // Native scrolling cancels touch pointers. Passive Touch Events keep tracking
    // the finger without capturing it or changing the browser's touch actions.
    if (event.pointerType === 'touch' && 'ontouchstart' in window) return;
    if (event.isPrimary === false || event.button > 0 || event.ctrlKey) return;
    if (event.touches?.length > 1 || event.target.closest?.('input, textarea, select, [contenteditable], audio, video')) {
      resetPointer();
      return;
    }
    activeUntil = performance.now() + 630;
    const point = event.touches?.[0] || event;
    const tap = event.type === 'pointerdown' || event.type === 'touchstart';
    const sample = {x:point.clientX, y:point.clientY, at:event.timeStamp};
    if (event.type === 'wheel') {
      // Follow the moving page under the cursor. Bound trackpad inertia and
      // normalize browsers that report whole lines or pages instead of pixels.
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      const scale = Math.min(.38*unit, 68/(Math.hypot(event.deltaX,event.deltaY) || 1));
      cursor = sample;
      pending = {x:sample.x - event.deltaX*scale, y:sample.y - event.deltaY*scale, wheel:true};
    } else if (tap || !cursor || sample.at - cursor.at > 180) {
      resetPointer();
      cursor = sample;
      if (tap) gust(sample.x, sample.y, 0, 0, 0, true);
    } else pending = sample;
  }
  const listeners = new AbortController();
  const options = {capture:true, passive:true, signal:listeners.signal};
  for (const type of ['pointerdown','pointermove','touchstart','touchmove','wheel']) {
    window.addEventListener(type, input, options);
  }
  window.addEventListener('touchend', () => {
    // A quick flick may finish between two animation frames.
    wake(1/60);
    resetPointer();
  }, options);
  for (const type of ['touchcancel','blur']) {
    window.addEventListener(type, resetPointer, options);
  }

  function snowfall(dt) {
    const damping = Math.exp(-4.3*dt);
    const wind = 4 + 8*Math.sin(time*.47);
    for (const flake of snow) {
      const z = flake.depth;
      const sway = Math.cos(time*(.55 + z*.4) + flake.phase);
      const fall = flake.crystal ? 31 + 18*z : 14 + 50*z*z;
      flake.y += (fall + flake.vy)*dt/(height+28);
      flake.x += ((wind + 13*sway)*(.4 + z) + flake.vx)*dt/(width+28);
      flake.vx *= damping;
      flake.vy *= damping;
      if (flake.y < 0) {
        flake.y = 0;
        flake.vy = 0;
      }
      if (flake.y > 1) {
        flake.y -= 1;
        flake.x = Math.random();
        flake.vx = flake.vy = 0;
      }
      if (flake.x > 1 || flake.x < 0) {
        flake.x += flake.x < 0 ? 1 : -1;
        flake.vx = 0;
      }
      const x = flake.x*(width+28)-14;
      const y = flake.y*(height+28)-14;
      const shimmer = .5 + .5*Math.sin(time*1.6 + flake.phase);
      // The centre stays quieter for synopses, controls and diary entries.
      const lift = Math.min(.38, (Math.abs(flake.vx) + Math.abs(flake.vy))*.003);
      const light = Math.min(1, (.66 + .34*Math.abs(flake.x*2-1))*(.71 + .29*shimmer) + lift);
      if (flake.crystal) {
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(flake.phase + time*(z-.5) + .4*sway);
        paint(haze,0,0,13,.28*light);
        paint(crystal,0,0,6+5*z,.63*light);
        ctx.restore();
      } else if (z > .91) {
        paint(haze,x,y,5 + 2*shimmer,.57*light);
      } else {
        paint(ice,x,y,1.15 + 1.8*z,(.53 + .46*z)*light);
      }
    }
  }

  // Lantern reflections rise gently along either side of the reading column.
  function reflections() {
    const band = Math.min(width*.22,156);
    for (let i=0; i<12; i++) {
      const phase = i*2.4;
      const drift = (time*(.016 + i%3*.006) + i*.38197)%1;
      const inset = band*(.49 + .43*Math.sin(time*.37 + phase));
      const x = i%2 ? width-inset : inset;
      const y = height*(1-drift);
      const pulse = .5 + .5*Math.cos(time*(1 + i%3*.3) + phase);
      const light = Math.sin(drift*Math.PI)*(.25 + .75*pulse*pulse);
      paint(gold,x,y,11 + 12*pulse,.63*light);
      paint(glint,x,y,3 + 5*pulse,light);
    }
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    // Use up to 60 fps for a gesture, then return to the quieter ambient rate.
    if (!width || !height || now-last < (now < activeUntil ? 15 : 32)) return;
    const dt = Math.min((now-last)/1000,.065);
    last = now;
    time += dt;
    ctx.clearRect(0,0,width,height);
    wake(dt);
    snowfall(dt);
    drawPowder(dt);
    reflections();
    scene?.draw(time);
  }
  function sync() {
    cancelAnimationFrame(frame);
    resetPointer();
    powder.length = slot = 0;
    if (!document.hidden) frame = requestAnimationFrame(draw);
  }
  function setScene(canvas) {
    scene?.stop();
    scene = canvas ? platform(canvas, gold, ice) : null;
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(sky);
  document.addEventListener('visibilitychange',sync);
  sync();

  function stop() {
    cancelAnimationFrame(frame);
    listeners.abort();
    document.removeEventListener('visibilitychange',sync);
    sizes.disconnect();
    scene?.stop();
    sky.remove();
  }
  return {setScene, stop};
}
