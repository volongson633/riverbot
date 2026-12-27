// Distances are in scene units. The three-unit hull represents approximately one metre.
(() => {
  const clamp = (v,a,b) => Math.min(b, Math.max(a,v));
  const {cos, sin, hypot, atan2, abs, PI} = Math;
  const layout = [
    [-.85, .03, 'green', 1.12],[-.63,.36,'bottle',.62],[-.48,-.28,'can',-.79],
    [-.35,.07,'bag',.54],[-.23,.51,'can',-.48],[-.185,-.405,'bottle',-.56],
    [.116,-.35,'green',.99],[.423,-.469,'bag',-.53],[.393,.46,'bottle',-.74],
    [.57,.006,'can',.58],[.82,.343,'green',.95],[.861,-.329,'bottle',.58]
  ];
  class Simulation {
    constructor(announce) {
      this.announce = announce;
      this.w = 11;
      this.h = 5;
      this.capacity = layout.length;
      this.reset();
    }
    reset() {
      this.time = 0;
      this.power = 100;
      this.speed = 35;
      this.light = this.auto = this.paused = false;
      this.belt = false;
      this.route = null;
      this.routeFinished = false;
      this.cargo = [];
      this.nextSlot = 0;
      this.target = null;
      this.cooldown = 0;
      this.boat = {x:0, z:.18, yaw:1.085, left:0,right:0,velocity:0};
      this.items = layout.map(([u,v,type,angle],id) => ({
        u,v,type,id,angle,progress:-1, x:u*this.w, z:v*this.h
      }));
      // Keep each object for the full round, even after it has left the water.
      this.trash = this.items.slice();
    }
    get count() {return this.cargo.length}
    inLayer(item,layer) {return !layer || Math.floor(item.slot/6)+1===layer}
    get dockX() {return -.693*this.w}
    get done() {return this.count===this.capacity || this.power<=0}
    shore(x,side) {
      const u=x/this.w;
      return side===-1
        ? this.h*(-.743 + .051*sin(u*6-1.6) + .037*cos(u*11+.5)+.011*sin(x*3))
        : this.h*(.906+.073*cos(u*6+.1)+.038*sin(u*9-.2)+.015*sin(x*3));
    }
    resize(w,h) {
      this.boat.x *= w/this.w;
      this.boat.z *= h/this.h;
      for(const item of this.trash) {
        item.x*=w/this.w;
        item.z*=h/this.h;
      }
      this.w=w;
      this.h=h;
      this.constrain();
    }
    constrain() {
      const b=this.boat;
      const fw=abs(sin(b.yaw)), fz=abs(cos(b.yaw));
      const dx=1.43*fw+.89*fz;
      const dz=1.43*fz+.89*fw;
      b.x=clamp(b.x, -this.w+dx, this.w-dx);
      let near=this.shore(b.x,-1)+dz+.2;
      const dockDist = abs(b.x-this.dockX);
      if(dockDist<2.5) {
        const limit=this.shore(this.dockX,-1)+1.54+dz;
        near=Math.max(near,limit-Math.max(0,dockDist-1.5)*1.9);
      }
      b.z=clamp(b.z,near,this.shore(b.x,1)-dz-.36);
    }
    stop() {
      this.auto=this.light=this.belt=false;
      this.route=null;
      this.routeFinished=false;
      this.target=null;
      this.boat.velocity=this.boat.left=this.boat.right=0;
    }
    setAuto(enabled) {
      if(this.route) this.stop();
      this.routeFinished=false;
      this.auto=enabled;
      this.target=null;
      if(enabled) {
        this.belt=true;
        if(!this.speed) this.speed=60;
      }
    }
    runRoute(straightSeconds=10,turnSeconds=4) {
      if(this.done || this.paused) return false;
      const straight=Number(straightSeconds), turn=Number(turnSeconds);
      if(!(straight>=.5 && straight<=30 && turn>=.5 && turn<=15)) return false;
      this.stop();
      this.route={phase:'straight',remaining:straight,turnSeconds:turn,blocked:false};
      return true;
    }
    advanceRoute(dt) {
      const b=this.boat, route=this.route;
      this.belt=false;
      // Fixed motor settings. Calibration changes run time, independently of manual speed.
      while(dt>0 && this.route) {
        const slice=Math.min(dt,route.remaining);
        dt-=slice;
        route.remaining-=slice;
        if(route.phase==='straight' && !route.blocked) {
          b.left=b.right=1.55/3.16;
          b.velocity=.5;
          const x=b.x+1.55*slice*sin(b.yaw), z=b.z+1.55*slice*cos(b.yaw);
          b.x=x;
          b.z=z;
          this.constrain();
          // Hold at the first obstacle instead of sliding sideways along the bank.
          if(x!==b.x || z!==b.z) {
            route.blocked=true;
            b.left=b.right=b.velocity=0;
          }
        } else if(route.phase==='turn') {
          b.left=PI/6;
          b.right=-b.left;
          b.yaw-=slice*PI/2;
          this.constrain();
        }
        if(route.remaining>1e-9) continue;
        b.left=b.right=b.velocity=0;
        if(route.phase==='straight') {
          route.phase='pause';
          route.remaining=.3;
        } else if(route.phase==='pause') {
          route.phase='turn';
          route.remaining=route.turnSeconds;
        } else {
          this.route=null;
          this.routeFinished=true;
        }
      }
    }
    steer(dt) {
      const b=this.boat;
      if(!this.target || this.target.progress>=0) {
        let closest=Infinity;
        this.target=null;
        for(const item of this.trash) {
          if(item.progress>=0) continue;
          const d=hypot(item.x-b.x,item.z-b.z);
          if(d<closest) {
            closest=d;
            this.target=item;
          }
        }
      }
      if(!this.target) return [0,0];
      const dx=this.target.x-b.x, dz=this.target.z-b.z;
      const a=atan2(dx,dz)-b.yaw;
      const turn=atan2(sin(a),cos(a));
      const dist=hypot(dx,dz);
      let gas=abs(turn)<.36 ? clamp((dist-1.42)*1.1,.27,1) : 0;
      if(dist<1.9 && abs(turn)>.25) gas=0;
      return [gas,-clamp(turn*3,-1,1)];
    }
    drive(dt,gas,turn) {
      const b=this.boat;
      if(this.auto) [gas,turn]=this.steer(dt);
      const strength=this.speed/100;
      const prevX=b.x,prevZ=b.z;
      // Differential drive. Turning is allowed even at zero forward speed.
      const norm=Math.max(1,abs(gas)+abs(turn));
      const amount=1-Math.exp(-dt*16);
      b.left+=(strength*(gas+turn)/norm-b.left)*amount;
      b.right+=(strength*(gas-turn)/norm-b.right)*amount;
      if(abs(b.left)<.001) b.left=0;
      if(abs(b.right)<.001) b.right=0;
      b.yaw+=(b.right-b.left)*1.5*dt;
      const travel=(b.left+b.right)*1.58*dt;
      b.x+=travel*sin(b.yaw);
      b.z+=travel*cos(b.yaw);
      this.constrain();
      b.velocity=dt ? hypot(b.x-prevX,b.z-prevZ)/(dt*3.1):0;
    }
    step(dt,gas=0,turn=0) {
      if(this.paused || this.done) return;
      this.time+=dt;
      this.cooldown-=dt;
      const b=this.boat;
      if(this.route) this.advanceRoute(dt);
      else this.drive(dt,gas,turn);
      this.power=Math.max(0,this.power-dt*(.013+(.5*(abs(b.left)+abs(b.right)))*.18+(this.belt?.043:0)+(this.light?.038:0)));
      const s=sin(b.yaw),c=cos(b.yaw);
      for(const item of this.trash) {
        if(item.progress>=0) {
          // Stopping the belt can't suspend an object that has cleared the roller.
          if(this.belt || item.progress>=.8) item.progress+=dt/1.56;
          if(item.progress>=1) {
            item.progress=1;
            this.cargo.push(item);
            this.announce('pickup',this.count);
          }
          continue;
        }
        const drift=this.time*.46+item.id*6.6;
        item.x=item.u*this.w+.195*sin(drift);
        item.z=item.v*this.h+.12*sin(drift*.72+item.id);
        const dx=item.x-b.x,dz=item.z-b.z;
        const forward=dx*s+dz*c,side=dx*c-dz*s;
        if(forward>-.06 && forward<1.94 && abs(side)<.75) {
          if(this.belt) {
            item.progress=0;
            item.slot=this.nextSlot++;
            item.offset=clamp(side,-.29,.29);
            if(item===this.target) this.target=null;
          } else if(!this.route && this.cooldown<=0) {
            this.announce('hint','Bật băng tải để thu rác');
            this.cooldown=5;
          }
        }
      }
      this.trash=this.trash.filter(item=>item.progress<1);
      if(this.done) {
        this.stop();
        this.announce('end');
      }
    }
  }
  window.Simulation=Simulation;
})();
