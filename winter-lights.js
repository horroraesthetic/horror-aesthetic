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

export function startWinter(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const gold = sprite('#ffad43', .1);
  const ruby = sprite('#ff4522', .07);
  const ice = sprite('#d6efff', .43);
  const haze = sprite('#cbe7ff', .04);
  const phone = matchMedia('(max-width:760px)');
  const random = Math.random;
  let art, scale, left, top, width, height, snow;
  let frame = 0, last = 0, time = 0, visible = false;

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
    snow = Array.from({length: Math.min(230, Math.ceil(width * height / 1450))}, () => ({
      x: random() * width, y: random() * height, depth: random(), phase: random() * Math.PI * 2
    }));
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

  function snowfall(dt) {
    const wind = 6 + 9 * Math.sin(time * .65);
    for (const flake of snow) {
      const z = flake.depth;
      flake.y += (14 + 49*z*z) * dt;
      flake.x += (wind + 10 * Math.cos(time + flake.phase)) * (.4 + z) * dt;
      if (flake.y > height+6) flake.y = -6;
      if (flake.x > width+6) flake.x = -6;
      if (flake.x < -6) flake.x = width+6;
      // Keep the text clear, especially on narrow phones.
      const dim = phone.matches ? flake.y > height-205 : flake.x < width*.42;
      const brightness = (.5 + .36 * z + .11 * Math.sin(time*2 + flake.phase)) * (dim ? .24 : 1);
      const near = z > .89;
      glow(near ? haze : ice, flake.x,flake.y, near ? 5.2 : .95 + 1.75*z, near ? brightness*.65 : brightness);
    }
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (!width || !height || now - last < 32) return;
    const dt = Math.min((now-last)/1000,.065);
    last = now;
    time += dt;
    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.translate(left,top);
    ctx.scale(scale,scale);
    ctx.globalCompositeOperation = 'lighter';
    illumination();
    fireworks();
    ctx.restore();
    snowfall(dt);
  }

  function sync() {
    if (visible && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(draw);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  const onscreen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  onscreen.observe(canvas);
  document.addEventListener('visibilitychange',sync);
  return () => {
    onscreen.disconnect();
    sizes.disconnect();
    document.removeEventListener('visibilitychange',sync);
    cancelAnimationFrame(frame);
    ctx.clearRect(0,0,width,height);
  };
}
