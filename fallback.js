// A top-down Canvas renderer for computers without WebGL. The controller,
// collisions, current and collection state all come from the same simulation.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const sin = Math.sin, cos = Math.cos;
  const navy = '#123653', white = '#f9fdff', gold = '#ffd02d';

  window.flatRiver = function flatRiver(viewport) {
    const canvas = document.createElement('canvas');
    const landscape = document.createElement('canvas');
    viewport.appendChild(canvas);
    const screen = canvas.getContext('2d', { alpha: false });
    const bg = landscape.getContext('2d', { alpha: false });
    let c = screen;
    let sx, sz, lastTime, belt = 0, left = 0, right = 0;
    const glints = [];

    function rect(color, x, z, w, h) {
      c.fillStyle = color;
      c.fillRect(x, z, w, h);
    }
    function ellipse(color, x, z, w, h) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, z, w, h, 0, 0, tau);
      c.fill();
    }
    function polygon(color, points) {
      c.fillStyle = color;
      c.beginPath();
      for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
      c.closePath();
      c.fill();
    }
    function line(color, width, x, z, x2, z2) {
      c.beginPath();
      c.strokeStyle = color;
      c.lineWidth = width;
      c.moveTo(x, z);
      c.lineTo(x2, z2);
      c.stroke();
    }
    function gradient(z1, z2, colors) {
      const grad = c.createLinearGradient(0, z1, 0, z2);
      colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color));
      return grad;
    }
    function world(sim) {
      c.setTransform(sx, 0, 0, sz, sim.w * sx, sim.h * sz);
      c.lineCap = 'round';
    }

    // Rebuild the stationary riverbanks only when the view changes size.
    function resize(sim) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = landscape.width = Math.max(1, Math.round(viewport.clientWidth * dpr));
      canvas.height = landscape.height = Math.max(1, Math.round(viewport.clientHeight * dpr));
      const { w, h, dockX } = sim;
      sx = canvas.width / (2 * w);
      sz = canvas.height / (2 * h);
      let seed = 719;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      c = bg;
      world(sim);
      rect(gradient(-h, h, ['#6de6ca', '#35c5ca', '#21aec5', '#34bdcc', '#73e8cb']), -w, -h, w * 2, h * 2);
      glints.length = 0;
      for (let i = 0; i < w * h * 6; i++) {
        const x = (2 * random() - 1) * w, z = (2 * random() - 1) * h;
        const len = 0.18 + random() * 1.27;
        polygon(i % 2 ? 'rgba(196,255,248,.065)' : 'rgba(4,116,162,.047)',
          [x, z, x + len, z - .06, x + len * .77, z + .05, x + .08, z + .077]);
        if (i % 3 === 0 && z > sim.shore(x, -1) + .36 && z < sim.shore(x, 1) - .36 &&
            (Math.abs(x - dockX) > 1 || z > sim.shore(dockX, -1) + 1.66)) {
          glints.push({ x, z, len: len * .29, phase: random() * tau });
        }
      }

      function boulder(x, z, r, tree) {
        const shades = tree ? (random() > .4
          ? ['#19795a', '#45b553', '#82cc44', '#b1df62']
          : ['#146f57', '#2b9b54', '#51be59', '#92d955'])
          : ['#617888', '#8d9e9e', '#bfcac3', '#dce1d4'];
        const corners = [];
        for (let i = 0; i < 8; i++) {
          const a = tau * (i + .3) / 8, d = r * (.81 + random() * .33);
          corners.push([x + cos(a) * d, z + sin(a) * d * .88]);
        }
        ellipse('rgba(6,74,64,.22)', x + r * .22, z + r * .29, r, r * .79);
        for (let i = 0; i < 8; i++) {
          polygon(shades[[0, 0, 1, 2, 3, 3, 2, 1][i]],
            [x - r * .13, z - r * .17, ...corners[i], ...corners[(i + 1) % 8]]);
        }
      }
      for (const side of [-1, 1]) {
        function bank(color, inset) {
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(-w, h * side);
          for (let i = 0; i <= 160; i++) {
            const x = w * (i / 80 - 1);
            c.lineTo(x, sim.shore(x, side) + side * inset);
          }
          c.lineTo(w, h * side);
          c.fill();
        }
        bank('rgba(139,250,222,.4)', -.34);
        bank('rgba(210,255,238,.68)', -.086);
        bank('#bf905e', 0);
        bank('#efd299', .072);
        bank('#48915a', .195);
        bank('#94cd54', .266);
        for (let x = -w; x < w; x += .125 + random() * .24) {
          if (side < 0 && Math.abs(dockX - x) < .89) continue;
          const z = sim.shore(x, side);
          if (random() < .54) boulder(x, z + side * random() * .22, .07 + random() * .235, false);
          else {
            for (let i = -1; i <= 1; i++) {
              line(i === 1 ? '#c4e75c' : '#40a44d', .041, x, z + side * .25,
                x + i * .089, z + side * (.36 + random() * .14));
            }
          }
        }
        for (let x = -w; x < w + .8; x += .55 + random() * .92) {
          if (side < 0 && Math.abs(dockX - x) < 1.42) continue;
          const z = sim.shore(Math.min(x, w), side);
          boulder(x, z + side * .72, .42 + random() * .48, true);
          boulder(x + .35, z + side * .46, .24 + random() * .21, true);
        }
      }
      c.save();
      c.translate(dockX, sim.shore(dockX, -1) + 1.5);
      rect('rgba(7,74,72,.26)', -.67, -2.12, 1.52, 2.22);
      rect('#734727', -.71, -2.2, 1.42, 2.22);
      for (let i = 0; i < 11; i++) {
        const z = -.2 * (i + 1);
        rect(['#c88646', '#d89c56', '#d39450'][i % 3], -.72, z, 1.44, .18);
        rect('#efb96a', -.71, z, 1.42, .026);
        line('#b9783a', .014, -.56 + random() * .44, z + .12, .13 + random() * .53, z + .12);
        for (const x of [-.57, .57]) ellipse('#714420', x, z + .08, .021, .021);
      }
      for (const x of [-.66, .66]) for (const z of [-.12, -.93, -1.75]) {
        ellipse('#754531', x, z, .12, .12);
        ellipse('#ffca86', x, z - .04, .097, .097);
        ellipse('#ae6638', x, z - .04, .058, .058);
      }
      c.restore();
      c = screen;
    }

    function litter(item, x, z, angle, scale, depth = scale) {
      c.save();
      c.translate(x, z);
      c.rotate(-angle);
      c.scale(scale, depth);
      ellipse('rgba(0,65,92,.29)', .024, .045, .327, .153);
      if (item.type === 'can') {
        rect('#dcebf1', -.232, -.115, .464, .23);
        rect(gradient(-.13, .13, ['#e11829', '#ff5354', '#ed142b', '#ae1021']), -.2, -.13, .4, .26);
        polygon(white, [-.107, -.13, -.041, -.13, .11, .13, .028, .13]);
        line('#ffd34b', .022, .01, -.12, .142, .12);
      } else if (item.type === 'bag') {
        for (const a of [-.15, .15]) {
          c.beginPath();
          c.strokeStyle = white;
          c.lineWidth = .057;
          c.ellipse(a, -.145, .074, .109, 0, 0, tau);
          c.stroke();
        }
        polygon('#e5f2ff', [-.25, -.09, .25, -.09, .294, .24, .09, .207, -.11, .258, -.276, .193]);
        polygon(white, [-.25, -.09, -.04, .153, .24, -.09, .09, .215, -.272, .195]);
        polygon('#bbd3e6', [.24, -.09, .25, .236, .13, .194]);
      } else {
        const green = item.type === 'green';
        const fill = green ? ['#129a4e', '#5ee37c', '#079656', '#10733f']
          : ['#9ad8fb', white, '#a6e3ff', '#73badc'];
        const ink = green ? '#ffbd36' : '#195dee';
        polygon(gradient(-.124, .124, fill),
          [-.32, -.087, -.29, -.124, .144, -.124, .242, -.053, .292, -.053,
            .292, .053, .242, .053, .144, .124, -.29, .124, -.32, .087]);
        rect(ink, .259, -.064, .078, .128);
        rect(green ? '#fff0bb' : white, -.154, -.124, .23, .248);
        rect(ink, -.132, -.124, .188, .248);
        line(white, .031, -.108, .033, .02, -.032);
        for (let j = 0; j < 3; j++) rect(fill[0], -.28 + .044 * j, -.11, .013, .215);
        line('rgba(255,255,255,.56)', .023, -.26, -.072, .155, -.072);
      }
      c.restore();
    }

    function carried(item) {
      const p = window.boatFittings.carriedPose(item);
      litter(item,p.x,p.z,p.yaw,p.scale,p.depth);
    }

    function captureBin(sim,output,layer) {
      c = output.getContext('2d');
      const s = output.width/1.68;
      c.setTransform(s,0,0,s,output.width/2,output.height/2+.899*s);
      rect('#367d8b',-.85,-1.54,1.7,1.3);
      rect('#e9f5f9',-.77,-1.54,1.54,1.26);
      rect('#94acbe',-.678,-1.464,1.356,1.18);
      rect(gradient(-1.44,-.41,['#0c1b29','#183648','#102538']),-.63,-1.426,1.26,1.07);
      for (const side of [-1,1]) {
        rect('#8198aa',side*.48-.105,-1.53,.21,.07);
        rect('#526d7d',side*.706-.02,-1.27,.04,.59);
        ellipse('#c4dee6',side*.706,-.68,.047,.047);
        rect('#ff731e',side*.713-.11,-.45,.22,.21);
      }
      rect('#e0eff2',-.63,-.366,1.26,.11);
      rect('#06b6a7',-.565,-.37,1.13,.12);
      for(const item of sim.cargo) if(sim.inLayer(item,layer))carried(item);
      if(!layer)for(const item of sim.trash) if(item.progress>=.76) carried(item);
      c = screen;
    }

    function robot(sim, dt) {
      const b = sim.boat;
      const fit = window.boatFittings;
      const ledColour = fit.colours[sim.light ? sim.rgb || 'white' : 'off'] || '#ffffff';
      const reach = fit.stripLength * sin(fit.stripLean);
      left += dt * b.left * 2.3;
      right += dt * b.right * 2.3;
      if (sim.belt) belt = (belt + dt * 1.42) % .636;
      c.save();
      c.translate(b.x, b.z);
      c.rotate(-b.yaw);
      rect('rgba(2,64,80,.26)', -.725, -1.444, 1.66, 3.1);
      if (sim.light) {
        const side = Math.sign(fit.stripX);
        const highlight = c.createLinearGradient(side*1.4,0,side*.78,0);
        highlight.addColorStop(0,ledColour+'00');
        highlight.addColorStop(1,ledColour+'97');
        ellipse(highlight,fit.stripX,fit.stripZ+reach/2,.5,.27+reach/2);
      }
      for (const sign of [-1, 1]) {
        const x = sign * .715;
        const wheel = sign > 0 ? left : right;
        const power = sign > 0 ? b.left : b.right;
        if (Math.abs(power) > .02) {
          for (let i = 0; i < 11; i++) {
            const age = ((Math.abs(wheel) + i * .16) % 1.6);
            c.globalAlpha = .7 * (1 - age / 1.6);
            ellipse('#dbffff', sign * (1 + age * .26 + .125 * sin(i * 15)),
              -1.02 - Math.sign(power) * age, .106, .05 + .069 * age);
          }
          c.globalAlpha = 1;
        }
        rect(navy, x - .099, -1.565, .198, 3.12);
        rect(white, x - .09, -1.52, .18, 2.99);
        rect('#ceebf1', x + sign * .058 - .022, -.16, .044, 1.47);
        rect('#e57d0d', sign * .967 - .135, -1.353, .27, .65);
        for (let j = 0; j < 5; j++) {
          const p = ((wheel + j * .2) % 1 + 1) % 1;
          rect(gold, sign * .967 - .143, -1.345 + p * .55, .286, .085);
        }
      }
      rect(navy, -.66, -1.553, 1.32, 3.008);
      // Project the raised lid onto the deck, keeping the stern hinge fixed.
      const depth = fit.panelLength * cos(fit.panelTilt);
      const raised = fit.panelLength * sin(fit.panelTilt);
      const edge = fit.hingeZ + depth;
      rect('#081f33',-.632,fit.hingeZ,1.264,1.14);
      for(const item of sim.cargo)carried(item);
      rect(gradient(edge,edge+raised*.55,['#000d1ec9','#000d1e00']),-.635,edge,1.27,raised*.55);
      rect(white, -.765, fit.hingeZ, 1.53, depth);
      rect('#10315a', -.701, fit.hingeZ+depth*.05, 1.402, depth*.9);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
        const x = -.666 + i * .169, z = fit.hingeZ + depth*(.09 + j*.205);
        rect('#8cbfdc', x, z, .168, depth*.204);
        rect((i + j) % 3 ? '#154881' : '#2160a4', x, z, .154, depth*.187);
      }
      for(const x of [-.475,.475])rect('#738c9f',x-.1,fit.hingeZ-.023,.2,.055);
      rect('#94afc2',-.765,edge,1.53,.037);
      rect(white, -.63, -.336, 1.26, 1.807);
      rect('#00897d', -.562, -.335, 1.124, 1.825);
      rect('#00b49c', -.529, -.335, 1.058, 1.785);
      for (let i = -5; i <= 5; i++) rect('#18c4a7', i * .092, -.33, .011, 1.779);
      for (let z = 1.325 - belt; z > -.39; z -= .636) {
        rect('#d7800c', -.525, z, 1.05, .064);
        rect(gold, -.525, z, 1.05, .044);
        for (let i = 0; i < 6; i++) rect('#ffe63c', -.501 + .177 * i, z - .042, .113, .074);
      }
      for (const x of [-.699, .699]) rect('#ff701e', x - .112, -.455, .224, .237);
      const lens=fit.lens;
      rect('#ff9e21',lens.x-.1465,lens.z-.361,.293,.252);
      rect(navy,lens.x-.0935,lens.z-.118,.187,.117);
      rect('#398bb8',lens.x-.052,lens.z-.026,.104,.036);
      // The upper hub is the pivot. Show a little of the mast's height in
      // the top view so the nine lenses remain readable on a small screen.
      c.save();
      c.translate(fit.stripX,fit.stripZ);
      c.scale(-Math.sign(fit.stripX),1);
      rect('#de510a',-.034,-.111,.11,.222);
      ellipse('#ff7921',.001,0,.067,.097);
      const rise = fit.stripLength * cos(fit.stripLean);
      c.rotate(.35);
      const height = reach + .33*rise, active = height-.075;
      rect('#ff701e',-.061,0,.122,height);
      rect('#151c20',-.042,.059,.084,active);
      const n = fit.count(sim.ledCount);
      if(sim.light)rect(ledColour+'59',-.119,.059,.238,active);
      if (n>64) rect(ledColour,-.029,.059,.058,active);
      else for(let i=0;i<n;i++) {
        const step = active/n;
        const emitter = Math.min(.055,step*.72);
        rect(ledColour,-.029,.059+(i+.5)*step-emitter/2,.058,emitter);
      }
      ellipse('#d5dde1',0,.017,.016,.016);
      c.restore();
      for (const item of sim.trash) if (item.progress >= 0) carried(item);
      c.restore();
    }

    // Perspective from the physical lens for devices without WebGL. Work in
    // 640x480 coordinates so snapshots, the feed and its tracker agree.
    const lens=window.boatFittings.lens;
    const focal=240/Math.tan(lens.fov*Math.PI/360), cp=cos(lens.down), sp=sin(lens.down);
    let currentSim, output, pose, nextFrame=0;
    function localPoint(x,z,y) {
      const forward=z-lens.z, below=lens.y-y;
      const depth=forward*cp+below*sp;
      if(depth<=.055 || depth>65)return null;
      const scale=focal/depth;
      return {x:320-(x-lens.x)*scale,y:240+(below*cp-forward*sp)*scale,scale};
    }
    function point(x,z,y) {
      const dx=x-pose.x,dz=z-pose.z;
      return localPoint(dx*pose.c-dz*pose.s,dx*pose.s+dz*pose.c,y);
    }
    function projectCamera(x,z,y=.1) {
      if(!output || !pose)return null;
      const p=point(x,z,y);
      if(!p || p.x<0 || p.y<0 || p.x>640 || p.y>480)return null;
      return {x:p.x/640,y:p.y/480};
    }
    function frontBelt() {
      const top=z=>.078+(1.46-z)*.396;
      function face(color,x0,x1,z0,z1,h0,h1) {
        const a=localPoint(x0,z0,h0), b=localPoint(x1,z0,h0);
        const d=localPoint(x0,z1,h1), e=localPoint(x1,z1,h1);
        polygon(color,[a.x,a.y,b.x,b.y,e.x,e.y,d.x,d.y]);
      }
      const strip=(color,x0,x1,h=0)=>face(color,x0,x1,1.46,.15,top(1.46)+h,top(.15)+h);
      strip('#00ae99',-.557,.557);
      for(let j=-5;j<=5;j++)strip('#2cc7ae',j*.09,j*.09+.008);
      for(let z=1.41-belt;z>.17;z-=.636) {
        const y=top(z);
        face('#e49318',-.52,.52,z,z-.025,y+.05,y);
        for(let j=0;j<6;j++) {
          const x=-.51+j*.18;
          face(gold,x,x+.115,z,z-.024,y+.102,y+.035);
        }
      }
      for(const side of [-1,1]) {
        strip('#6c8999',side*.557,side*.638,.018);
        strip(white,side*.557,side*.638,.04);
        face('#e7f0f7',side*.63,side*.81,1.51,.15,.152,.35);
        face('#abc5d6',side*.794,side*.81,1.51,.15,.16,.36);
      }
    }
    function snapCamera() {
      if(!output || !currentSim)return null;
      const sim=currentSim, b=sim.boat;
      pose={x:b.x,z:b.z,c:cos(b.yaw),s:sin(b.yaw)};
      c=output.getContext('2d');
      c.setTransform(output.width/640,0,0,output.height/480,0,0);
      const horizon=240-focal*sp/cp;
      rect(gradient(0,horizon,['#72c4fa','#ceebf6']),0,0,640,horizon+1);
      for(let k=0;k<2;k++){
        const ridge=[-5,horizon+1];
        for(let x=-5;x<=645;x+=10) {
          const a=b.yaw-Math.atan((x-320)/focal);
          ridge.push(x,horizon-30+11*k+9*sin(11*a+k)+5*cos(29*a));
        }
        polygon(k?'#83bbc6':'#accfd8',[...ridge,645,horizon+1]);
      }
      rect(gradient(horizon,480,['#aadfdf','#37c3c7','#1fa7bf']),0,horizon,640,480-horizon);
      for(const g of glints) {
        const p=point(g.x,g.z,.01);
        if(!p || p.x<0 || p.y>480 || p.x>640)continue;
        const len=Math.min(48,p.scale*g.len*.55);
        line('rgba(245,255,255,'+(.26+.19*sin(sim.time+g.phase))+')',1.4,p.x-len,p.y,p.x+len,p.y);
      }
      // Render the same two winding shores from far to near.
      const banks=[];
      for(const side of [-1,1])for(let k=-72;k<=72;k++) {
        const x=k*.59,z=sim.shore(x,side);
        const p=point(x,z,0);
        if(!p || p.x < -p.scale || p.x>640+p.scale || p.y>610)continue;
        banks.push({...p,k,side});
      }
      banks.sort((a,b)=>a.scale-b.scale);
      for(const {x,y,scale:s,k,side} of banks) {
        c.globalAlpha=Math.min(1,.45+s*.023);
        ellipse('#dcb67a',x,y-.11*s,s*.71,s*.13);
        ellipse('#86bd50',x,y-.28*s,s*.74,s*.22);
        const r=(.54+.14*sin(k*5.6+side))*s;
        ellipse('#27875b',x,y-.24*s-r,r*1.1,r*1.18);
        ellipse(k%2?'#77ba50':'#51a54b',x-r*.19,y-.29*s-r*1.22,r*.83,r*.92);
      }
      c.globalAlpha=1;
      const dock=point(sim.dockX,sim.shore(sim.dockX,-1)+1.5,.14);
      if(dock && dock.y<540) {
        const {x,y,scale:s}=dock;
        rect('#996034',x-.68*s,y-.09*s,1.36*s,.18*s);
        for(const side of [-1,1])rect('#71462e',x+side*.6*s-.056*s,y-.27*s,.112*s,.46*s);
      }
      const visible=[];
      for(const item of sim.trash) {
        const load=item.progress>=0?window.boatFittings.carriedPose(item):null;
        const p=load ? localPoint(load.x,load.z,load.y) : point(item.x,item.z,.1);
        if(!p || p.x<-.4*p.scale || p.x>640+.4*p.scale || p.y>480+.3*p.scale)continue;
        visible.push({item,p,load});
      }
      visible.sort((a,b)=>a.p.scale-b.p.scale);
      for(const {item,p,load} of visible)if(!load)litter(item,p.x,p.y,.25*sin(item.angle-b.yaw),p.scale);
      frontBelt();
      for(const {item,p,load} of visible)if(load)litter(item,p.x,p.y,load.roll,p.scale*load.scale);
      c=screen;
      nextFrame=performance.now()+125;
      return output;
    }
    function setCamera(canvas) {
      output=canvas;
      pose=null;
      nextFrame=0;
      if(output && currentSim)snapCamera();
    }
    function draw(sim,{binCanvas=null,layer=0}={}) {
      currentSim=sim;
      if (!sx) resize(sim);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(landscape, 0, 0);
      world(sim);
      for (const g of glints) {
        const t = g.phase + sim.time;
        c.globalAlpha = .225 + .17 * sin(t * 1.64);
        ellipse('#dfffff', g.x + .135 * sin(t), g.z, g.len * (.84 + .22 * sin(t)), .016);
      }
      c.globalAlpha = 1;
      for (const item of sim.trash) {
        if (item.progress >= 0) continue;
        const wave = sin(sim.time * 2 + item.x);
        ellipse('rgba(190,254,255,.51)', item.x, item.z + .081, .37 + wave * .032, .118);
        litter(item, item.x, item.z + wave * .017, item.angle + .052 * wave, 1);
      }
      robot(sim, lastTime == null ? 0 : Math.max(0, Math.min(.1, sim.time - lastTime)));
      if(binCanvas)captureBin(sim,binCanvas,layer);
      if(output && performance.now()>=nextFrame)snapCamera();
      lastTime = sim.time;
    }
    return { resize, draw, setCamera, snapCamera, projectCamera };
  };
})();
