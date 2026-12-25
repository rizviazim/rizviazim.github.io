'use strict';
/* Opening scene: every reported library book is one point, drawn with WebGL. */
(() => {
  const cv = $('field'), hero = $('hero'), gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  let W, H, per, geo, n = 0, m = 0, intro = still ? 1 : 0, verified = false, stop = () => {}, seen = true, raf = 0, t0 = performance.now(), auto = 0;
  const ptr = { x: -999, y: -999, a: 0, to: 0 };
  let prog, buf, U = {};
  const VS = `precision highp float;
    attribute vec2 a_pos; attribute vec4 a_i; attribute float a_y2;
    uniform vec2 u_res,u_ptr; uniform float u_dpr,u_size,u_t,u_in,u_m,u_pa,u_base,u_room,u_dim; varying vec4 v;
    void main(){
      vec2 p=a_pos; float k=a_i.x,d=a_i.y,e=a_i.z,c=a_i.w,s=u_size,al=1.;
      float w=.5+.5*sin(p.x*.011-u_t*1.25+p.y*.016+e*1.1);
      vec3 col=mix(vec3(.47,.55,.9),vec3(.97,.96,.94),w*w);
      if(k<2.5){
        float q=clamp(u_in*1.7-d*.35-c/24.*.35,0.,1.); q=1.-pow(1.-q,3.); p.y-=(1.-q)*(p.y+40.);
        float h=clamp((u_base-p.y)/u_room,0.,1.);
        p.x+=sin(u_t*.9+p.y*.011)*8.*h*h; p.y+=sin(u_t*1.5+c*.55)*2.5*h;
      }
      if(k>.5&&k<1.5&&u_m>0.){
        float b=clamp(u_m*2.1-.35-d*.75,0.,1.); col=mix(col,vec3(1.,.49,.36),clamp(u_m*6.,0.,1.));
        float an=e*6.283; p+=vec2(cos(an)*150.,sin(an)*90.-120.*d)*b*b; al=1.-b; s*=1.+b*1.8;
      } else if(k>1.5&&k<2.5){ al=clamp(u_m*2.-.8,0.,1.); col=vec3(.95,.71,.25); }
      else if(k>2.5){
        float f=fract(u_t*(.05+.09*e)+d); p.y=mix(-10.,mix(a_pos.y,a_y2,u_m),f*f*(1.6-.6*f));
        al=.75*smoothstep(0.,.12,f)*(1.-smoothstep(.93,1.,f))*u_in*mix(u_dim,1.,smoothstep(.56,.66,p.y/u_res.y)); s=max(2.,u_size*1.15); col=vec3(.72,.78,1.);
      }
      vec2 r=p-u_ptr; float f=exp(-dot(r,r)/4200.)*u_pa; p+=normalize(r+.001)*f*34.; s*=1.+f*.9;
      gl_Position=vec4(p.x/u_res.x*2.-1.,1.-p.y/u_res.y*2.,0.,1.); gl_PointSize=max(1.,s*u_dpr); v=vec4(col*al,al);
    }`;
  const FS = 'precision mediump float; varying vec4 v; void main(){ gl_FragColor=v; }';
  if (gl) {
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [['a_pos', 2, 0], ['a_i', 4, 8], ['a_y2', 1, 24]].forEach(([k, c, o]) => { const l = gl.getAttribLocation(prog, k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 28, o); });
    ['res', 'ptr', 'dpr', 'size', 't', 'in', 'm', 'pa', 'base', 'room', 'dim'].forEach(k => { U[k] = gl.getUniformLocation(prog, 'u_' + k); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  function build() {
    const dpr = Math.min(devicePixelRatio || 1, 2); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    const pad = parseFloat(getComputedStyle(document.querySelector('.hero-text')).paddingLeft), small = W < 760;
    per = small ? 5 : 1;
    const band = (W - pad * 2) / 24, cw = band * .8, base = H - 48, top = 40, room = base - top;
    const pitch = Math.sqrt(cw * room / (4700 / per)), nc = Math.max(1, Math.floor(cw / pitch));
    geo = { pad, band, base, room, pitch, nc, small, dpr };
    const a = [], hgt = b => base - b / per / nc * pitch;
    schools.forEach((s, c) => {
      const [rp, v] = s.v[1], x0 = pad + band * c + (band - cw) / 2, good = Math.round(Math.min(rp === null ? 0 : rp, v) / per), total = Math.round((rp === null ? v : rp) / per);
      for (let i = 0; i < total; i++) a.push(x0 + (i % nc + .5) * (cw / nc), base - (Math.floor(i / nc) + .5) * pitch, rp === null ? 2 : i < good ? 0 : 1, rnd(), rnd(), c, 0);
      if (rp !== null) for (let i = 0; i < (small ? 5 : 16); i++) a.push(x0 + rnd() * cw, hgt(rp), 3, rnd(), rnd(), c, hgt(v));
    });
    n = a.length / 7;
    if (gl) {
      gl.viewport(0, 0, cv.width, cv.height); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW);
      gl.uniform2f(U.res, W, H); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.size, Math.max(1, pitch * .74)); gl.uniform1f(U.base, base); gl.uniform1f(U.room, room); gl.uniform1f(U.dim, small ? .7 : .16);
    }
    const tag = $('tag'), sx = pad + band * 19 + 12;
    tag.style.cssText = small ? `right:${W - (pad + band * 18) + 14}px;bottom:${H - top - 60}px;text-align:right` : `left:${sx + 4}px;top:${top + 34}px;max-width:${Math.max(130, W - sx - 24)}px`;
    $('cols').style.cssText = `left:${pad}px;right:${pad}px`;
    $('cols').innerHTML = schools.map((s, c) => `<span>${band > 30 || [0, 9, 18, 23].includes(c) ? s.id : ''}</span>`).join('');
    $('dot-key').textContent = per === 1 ? 'Each dot is one book.' : `Each dot is ${per} books.`;
    draw();
  }
  function draw() {
    if (!geo) return;
    if (!gl) { const g = cv.getContext('2d'); if (!g) return; g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = '#c9d0f0'; schools.forEach((s, c) => { const h = (verified ? s.v[1][1] : s.v[1][0] || 0) / per / geo.nc * geo.pitch; g.fillRect((geo.pad + geo.band * (c + .1)) * geo.dpr, (geo.base - h) * geo.dpr, geo.band * .8 * geo.dpr, h * geo.dpr); }); return; }
    ptr.a += (ptr.to - ptr.a) * .12;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.t, still ? 4 : (performance.now() - t0) / 1000); gl.uniform1f(U.in, intro); gl.uniform1f(U.m, m); gl.uniform2f(U.ptr, ptr.x, ptr.y); gl.uniform1f(U.pa, still ? 0 : ptr.a);
    gl.drawArrays(gl.POINTS, 0, n);
  }
  function loop() { raf = 0; draw(); if (seen && !still) raf = requestAnimationFrame(loop); }
  function label() {
    const t = $('tag'); t.classList.toggle('bad', verified);
    t.innerHTML = verified ? '<b>470</b>in the school log at S19. Someone typed an extra zero.' : '<b>4,700</b>books reported by S19, a school with 183 students';
    $('count-text').textContent = verified ? 'confirmed at the schools. 4,939 had no record, and S10 had not reported 410.' : 'library book checkouts reported by 24 schools. How many are real?';
    $('verify').textContent = verified ? 'Show the reports again' : 'Check the school records';
  }
  function flip() {
    clearTimeout(auto); stop(); intro = 1; verified = !verified; label();
    const from = m, to = verified ? 1 : 0; roll($('count'), 'hero', verified ? 12913 : 17442, '', 1500);
    stop = tween(2300, p => { m = from + (to - from) * p; if (still) draw(); });
  }
  $('verify').addEventListener('click', flip);
  hero.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.to = e.pointerType === 'touch' ? 0 : 1;
    const c = Math.floor((ptr.x - geo.pad) / geo.band), s = schools[c]; if (!s || e.target.closest('a,button,h1,p') || ptr.y > geo.base + 30) return hideTip();
    const v = verified ? s.v[1][1] : (s.v[1][0] || 0); if (ptr.y < geo.base - v / per / geo.nc * geo.pitch - 14) return hideTip();
    showTip(`<b>${s.id}, Area ${s.area}</b>Reported: ${s.v[1][0] === null ? 'blank' : fmt(s.v[1][0])}${verified ? `<br>In the school log: ${fmt(s.v[1][1])}` : ''}`, e.clientX, e.clientY);
  });
  hero.addEventListener('pointerleave', () => { ptr.to = 0; hideTip(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) loop(); }).observe(hero);
  let w = innerWidth, t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (innerWidth !== w || !geo.small) { w = innerWidth; build(); } }, 120); });
  shownNum.hero = 17442; label(); build(); loop();
  if (!still) { stop = tween(2100, p => { intro = p; }); auto = setTimeout(() => { if (seen && !verified) flip(); }, 7000); }
})();
