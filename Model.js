class Model {
  constructor(gl, filePath) {
    this.filePath = filePath;
    this.color = [1.0, 1.0, 1.0, 1.0];
    this.matrix = new Matrix4();

    this.loader = new OBJLoader(this.filePath);
    this.loader.parseModel().then(() => {
      this.modelData = this.loader.getModelData();

      this.vertexBuffer = gl.createBuffer();
      this.normalBuffer = gl.createBuffer();

      if (!this.vertexBuffer || !this.normalBuffer) {
        console.log("Failed to create buffer for", this.filePath);
        return;
      }
    });
  }
  render(gl, program) {
    if (!this.loader.isFullyLoaded) return;

    const verts = this.modelData.vertices;
    const expanded = [];

    for (let i = 0; i < verts.length; i += 3) {
      expanded.push(verts[i], verts[i+1], verts[i+2]);  // position
      expanded.push(1, 1, 1); // color
      expanded.push(0, 0);    // UV
    }

    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(expanded), gl.STATIC_DRAW);

    gl.uniformMatrix4fv(gl.program.u_ModelMatrix, false, this.matrix.elements);

    gl.drawArrays(gl.TRIANGLES, 0, verts.length / 3);
  }
  
}