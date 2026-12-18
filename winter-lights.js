// Coordinates are in the two original compositions, scaled to 500 and 1000 units wide.
const portrait = {
  width: 500, height: 750, star: [383, 91],
  lights: [[378,126],[398,141],[362,153],[406,174],[355,182],[383,196],[423,209],
    [346,221],[398,233],[451,249],[324,264],[369,250],[425,269],[455,283],[311,295],
    [354,303],[391,284],[422,318],[468,334],[302,350],[339,338],[364,355],[416,363],[445,375]],
  lanterns: [[55,264],[85,278],[107,330],[491,326],[165,330]],
  bursts: [[269,99,36],[317,70,26],[295,111,24]]
};
const wide = {
  width: 1000, height: 400, star: [824,29],
  lights: [[821,59],[836,75],[802,85],[847,90],[816,104],[865,110],[793,120],
    [840,135],[778,142],[883,151],[805,166],[854,172],[895,187],[771,192],[810,203],
    [918,214],[847,222],[750,234],[796,246],[883,248],[924,264],[766,278],[825,260],
    [854,292],[905,286],[781,300]],
  lanterns: [[426,183],[459,198],[502,250],[985,237],[560,253]],
  bursts: [[715,52,36],[756,31,24],[741,66,23]]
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
function shrine(canvas, gold, ice) {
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
    art = phone.matches ? portrait : wide;
    scale = Math.max(width / art.width, height / art.height);
    left = (width - art.width * scale) * (phone.matches ? .5 : .7);
    top = phone.matches ? (height - art.height * scale) * (innerWidth < 500 ? .30 : .15) : 0;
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

  // Spark trails expand against air resistance, then fall and fade behind the shrine.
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
        x: Math.random(), y: Math.random(), depth: Math.random(),
        phase: Math.random()*Math.PI*2, crystal: snow.length%24 === 0
      });
    }
  }

  function paint(tile, x, y, radius, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(tile, x-radius, y-radius, radius*2, radius*2);
  }

  function snowfall(dt) {
    const wind = 4 + 8*Math.sin(time*.47);
    for (const flake of snow) {
      const z = flake.depth;
      const sway = Math.cos(time*(.55 + z*.4) + flake.phase);
      flake.y += (flake.crystal ? 31 + 18*z : 14 + 50*z*z)*dt/(height+28);
      flake.x += (wind + 13*sway)*(.4 + z)*dt/(width+28);
      if (flake.y > 1) {
        flake.y -= 1;
        flake.x = Math.random();
      }
      if (flake.x > 1) flake.x -= 1;
      if (flake.x < 0) flake.x += 1;
      const x = flake.x*(width+28)-14;
      const y = flake.y*(height+28)-14;
      const shimmer = .5 + .5*Math.sin(time*1.6 + flake.phase);
      // The centre stays quieter for synopses, controls and diary entries.
      const light = (.66 + .34*Math.abs(flake.x*2-1))*(.71 + .29*shimmer);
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
    if (!width || !height || now-last < 32) return;
    const dt = Math.min((now-last)/1000,.065);
    last = now;
    time += dt;
    ctx.clearRect(0,0,width,height);
    snowfall(dt);
    reflections();
    scene?.draw(time);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!document.hidden) frame = requestAnimationFrame(draw);
  }
  function setScene(canvas) {
    scene?.stop();
    scene = canvas ? shrine(canvas, gold, ice) : null;
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(sky);
  document.addEventListener('visibilitychange',sync);
  sync();

  function stop() {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange',sync);
    sizes.disconnect();
    scene?.stop();
    sky.remove();
  }
  return {setScene, stop};
}
