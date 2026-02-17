class Camera {
    constructor(aspectRatio, near, far){
      this.fov = 60;
      this.eye = new Vector3([-0.9, 0, -2.5]);   //start a bit above ground
      this.up = new Vector3([0, 1, 0]);
      this.at = new Vector3([0,0, 0])

      //look up 
      this.pitch = 0;
      this.maxPitch = 85;

      this.viewMatrix = new Matrix4();

      this.projectionMatrix = new Matrix4();
      this.projectionMatrix.setPerspective(this.fov, aspectRatio, near, far);

      // Tunables
      this.moveSpeed = 0.25;     // world units per step
      this.turnSpeed = 3.0;      // degrees per key press (Q/E)
      this.mouseSensitivity = 0.2; // degrees per pixel moved

      this.updateView();
    }

    updateProjection(aspectRatio, near = 0.1, far = 1000) {
      this.projectionMatrix.setPerspective(this.fov, aspectRatio, near, far);
    }

    //forward direction (at - eye), normalized
    _forward() {
      const f = new Vector3();
      f.set(this.at);
      f.sub(this.eye);
      f.normalize();
      return f;
    }

    //right direction, normalized (f x up)  
    _right() {
      const f = this._forward();
      const s = Vector3.cross(f, this.up); // right = forward x up
      s.normalize();
      return s;
    }

    moveForward(){
      //compute forward vector f = at - eye
      //create a new vector f: let f = new Vector3();
      //Set f to be equal to at: f.set(at);
      //subtract eye from f; f.sub(eye);
      //Normalize f usign f.normalize();
      // Scale f by a desired "speed" value: f.mul(speed)
      // Add forward vevtor to both eye and center: eye += f; at+=f;
      const f = this._forward();
      f.mul(this.moveSpeed);

      this.eye.add(f);
      this.at.add(f);
      this.updateView();
    }

    moveBackwards(){
      const f = this._forward();
      f.mul(this.moveSpeed);

      this.eye.sub(f);
      this.at.sub(f);
      this.updateView();
    }

    moveLeft(){
      const r = this._right();
      r.mul(this.moveSpeed);

      this.eye.sub(r);
      this.at.sub(r);
      this.updateView();
    }

    moveRight(){
      const r = this._right();
      r.mul(this.moveSpeed);

      this.eye.add(r);
      this.at.add(r);
      this.updateView();
    }

    panLeft(deg = this.turnSpeed){
      this._yaw(deg);
    }

    panRight(deg = this.turnSpeed){
      this._yaw(-deg);
    }

    panByMouseDelta(dxPixels, dyPixels) {
      const xdeg = dxPixels * this.mouseSensitivity;
      const ydeg = dyPixels * this.mouseSensitivity;
      this._yaw(-xdeg);
      this._pitch(-ydeg);
    }

    _yaw(deg) {
      // f = at - eye (NOT normalized is fine; keeps distance)
      const f = new Vector3();
      f.set(this.at);
      f.sub(this.eye);

      // rotate around up axis
      const rot = new Matrix4();
      rot.setRotate(
        deg,
        this.up.elements[0],
        this.up.elements[1],
        this.up.elements[2]
      );

      const fPrime = rot.multiplyVector3(f);

      // at = eye + fPrime
      this.at.set(this.eye);
      this.at.add(fPrime);

      this.updateView();
    }

    _pitch(deg) {
      // clamp pitch so you don't flip
      const next = this.pitch + deg;
      if (next > this.maxPitch) deg = this.maxPitch - this.pitch;
      if (next < -this.maxPitch) deg = -this.maxPitch - this.pitch;
      this.pitch += deg;

      // forward vector (not normalized keeps distance)
      const f = new Vector3();
      f.set(this.at);
      f.sub(this.eye);

      // right axis = forward x up
      const r = Vector3.cross(f, this.up);
      r.normalize();

      // rotate forward around right axis
      const rot = new Matrix4();
      rot.setRotate(deg, r.elements[0], r.elements[1], r.elements[2]);
      const fPrime = rot.multiplyVector3(f);

      // at = eye + fPrime
      this.at.set(this.eye);
      this.at.add(fPrime);

      this.updateView();
    }

    updateView(){
      // this.viewMatrix.setLookAt(this.eye.elements[0], this.eye.elements[1], this.eye.elements[2],
      //                   this.center.elements[0], this.center.elements[1], this.center.elements[2],
      //                   this.up.elements[0], this.up.elements[1], this.up.elements[2]);
      this.viewMatrix.setLookAt(
        this.eye.elements[0], this.eye.elements[1], this.eye.elements[2],
        this.at.elements[0],  this.at.elements[1],  this.at.elements[2],
        this.up.elements[0],  this.up.elements[1],  this.up.elements[2]
      );
    }

}
