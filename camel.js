function drawCube(M, rgba) {
    // model matrix uniform used by your shader
  const u_ModelMatrix = gl.getUniformLocation(gl.program, "u_ModelMatrix");
  gl.uniformMatrix4fv(u_ModelMatrix, false, M.elements);

  // camel uses solid color (no texture)
  gl.uniform1f(u_texColorWeight, 0.0);
  gl.uniform4f(u_baseColor, rgba[0], rgba[1], rgba[2], rgba[3]);

  // any texIndex is fine when texColorWeight=0
  gl.uniform1i(u_texIndex, 0);

  // send cube vertices (pos+color+uv = 8 floats/vertex) to the SAME bound ARRAY_BUFFER
  const temp = new cube();
  gl.bufferData(gl.ARRAY_BUFFER, temp.vertices, gl.STATIC_DRAW);
  gl.drawArrays(gl.TRIANGLES, 0, temp.vertices.length / 8);
}

function renderCamel(parent) {

    const C_BODY  = [0.55, 0.33, 0.18, 1.0];
    const C_HUMP  = [0.45, 0.27, 0.14, 1.0];
    const C_LEG   = [0.40, 0.25, 0.13, 1.0];
    const C_FOOT  = [0.30, 0.18, 0.10, 1.0];
    const C_HEAD  = [0.60, 0.40, 0.22, 1.0];
    const C_SNOOT = [0.70, 0.55, 0.35, 1.0];
    const C_TAIL  = [0.35, 0.22, 0.12, 1.0];

    // setGlobalRotationUniform();

    // ---- BODY (camel) ----
    const bodyM = new Matrix4(parent);
    // bodyM.rotate(270);
    bodyM.rotate(180, 0, 1, 0);   // X axis
    bodyM.translate(0.0, -0.15, 0.0);
    bodyM.scale(0.45, 0.18, 0.25);
    drawCube(bodyM, C_BODY);
    
    //to cover the empy side of the cube
    const bodyMM = new Matrix4(parent);
    bodyMM.translate(0.0, -0.15, 0.0);
    bodyMM.scale(0.45, 0.18, 0.25);
    drawCube(bodyMM, C_BODY);

    const humpM = new Matrix4(parent);
    humpM.translate(-0.02, 0.05, 0.0);
    humpM.scale(0.22, 0.18, 0.18);
    drawCube(humpM,C_HUMP);
    //cover hump other side
    const humpMM = new Matrix4(parent);
    humpMM.rotate(180, 1, 0, 0);   // X axis
    humpMM.translate(-0.02, 0.05, 0.0);
    humpMM.scale(0.22, 0.18, 0.18);
    drawCube(humpMM,C_HUMP);

    const tail1M = new Matrix4(parent);
    tail1M.translate(-0.44, -0.10, 0.0);
    tail1M.scale(0.05, 0.14, 0.05);
    drawCube(tail1M,C_TAIL);
    //cover side 
    const tail1MM = new Matrix4(parent);
    tail1MM.rotate(180, 0, 0, 1);   // X axis
    tail1MM.translate(-0.44, -0.10, 0.0);
    tail1MM.scale(0.05, 0.14, 0.05);
    drawCube(tail1MM,C_TAIL);

    const tailTipM = new Matrix4(parent);
    tailTipM.translate(-0.46, -0.22, 0.0);
    tailTipM.scale(0.06, 0.06, 0.06);
    drawCube(tailTipM,C_TAIL);
    //coverside of tail cube
    const tailTipMM = new Matrix4(parent);
    tail1MM.rotate(180, 1, 0, 0);   // X axis
    tailTipMM.translate(-0.46, -0.22, 0.0);
    tailTipMM.scale(0.06, 0.06, 0.06);
    drawCube(tailTipMM,C_TAIL);


 //legs
  const legs = [
    [ 0.3, -0.50,  0.15],
    [-0.3, -0.50, -0.15],
    [ 0.3, -0.50, -0.15],
    [-0.3, -0.50,  0.15],
  ];

    // starting postion aka hip
    const hipY = -0.35;
    const frontZ =  0.15;
    const backZ  = -0.15;
    const leftX  =  0.30;
    const rightX = -0.30;

//  one leg + foot
function drawLegWithFoot(hipX, hipY, hipZ, swingDeg) {
    const hip = new Matrix4(parent);
    hip.translate(hipX, hipY, hipZ);
    hip.rotate(swingDeg, 0, 0, 1);     // swing backAndForward

    const legM = new Matrix4(hip);
    legM.translate(0, -0.12, 0);
    legM.scale(0.05, 0.25, 0.05);
    drawCube(legM, C_LEG);

    //cover empty side of cube 
    const legMM = new Matrix4(hip);
    legMM.rotate(180, 0, 1, 0);   // X axis
    legMM.translate(0, -0.12, 0);
    legMM.scale(0.05, 0.25, 0.05);
    drawCube(legMM, C_LEG);

    const footM = new Matrix4(hip);
    footM.translate(0, -0.34, 0);
    footM.scale(0.10, 0.03, 0.10);
    drawCube(footM, C_FOOT);

    //cover empty side of cube 
    const footMM = new Matrix4(hip);
    footMM.rotate(180, 0, 1, 0);   // X axis
    footMM.translate(0, -0.34, 0);
    footMM.scale(0.10, 0.03, 0.10);
    drawCube(footMM, C_FOOT);
}

    
    const A =  g_legSwing;
    const B = -g_legSwing;

    // foot1
    drawLegWithFoot(leftX,  hipY, frontZ, A);
    // foot2
    drawLegWithFoot(rightX, hipY, frontZ, B);
    // foot3
    drawLegWithFoot(leftX,  hipY, backZ,  B);
    // foot3
    drawLegWithFoot(rightX, hipY, backZ,  A);

  // CHAIN EXAMPLE (3-level limb body)+
  //  neck slider + neck slider + head and snot (four level)

    // Base of the neck (attached to body)
    const neckBase = new Matrix4(parent);
    neckBase.translate(0.33, 0.00, 0.0);
    neckBase.rotate(g_neckAngle, 0, 0, 1); // UP/DOWN nod
    //cover misisng side neck
    const neckBase2 = new Matrix4(parent);
    neckBase2.rotate(180, 0, 1, 0);   // X axis
    neckBase2.translate(0.33, 0.00, 0.0);
    neckBase2.rotate(g_neckAngle, 0, 0, 1); // UP/DOWN nod

    // Neck segment 1
    const neck1M = new Matrix4(neckBase);
    neck1M.translate(0.0, 0.08, 0.0);
    neck1M.scale(0.07, 0.16, 0.09);
    drawCube(neck1M, C_HEAD);
    //cover neck segment1
    const neck1MM = new Matrix4(neckBase);
    neck1MM.rotate(180, 0, 1, 0);   // X axis
    neck1MM.translate(0.0, 0.08, 0.0);
    neck1MM.scale(0.07, 0.16, 0.09);
    drawCube(neck1MM, C_HEAD);

    // Neck segment 2 frame (at the top of neck1)
    const neck2Frame = new Matrix4(neckBase);
    neck2Frame.translate(0.10, 0.18, 0.0);
    neck2Frame.rotate(g_neck2Angle,0,0,1)


    // Neck segment 2
    const neck2M = new Matrix4(neck2Frame);
    neck2M.scale(0.09, 0.16, 0.09);
    drawCube(neck2M, C_HEAD);
    //cover side of neckSegment2
    const neck2MM = new Matrix4(neck2Frame);
    neck2MM.rotate(180, 0, 1, 0);   // X axis
    neck2MM.scale(0.09, 0.16, 0.09);
    drawCube(neck2MM, C_HEAD);


    // Head frame (at the end of neck2)
    const headFrame = new Matrix4(neck2Frame);
    headFrame.translate(0.12, 0.08, 0.0);
    headFrame.rotate(g_headAngle, 0, 0, 0.5);


    // Head
    const headM = new Matrix4(headFrame);
    headM.scale(0.12, 0.09, 0.10);
    drawCube(headM, C_HEAD);
    //cover side of head
    const headMM = new Matrix4(headFrame);
    headMM.rotate(180, 0, 1, 0);   // X axis
    headMM.scale(0.12, 0.09, 0.10);
    drawCube(headMM, C_HEAD);

    // Snout frame (in front of head)
    const snoutFrame = new Matrix4(headFrame);
    snoutFrame.translate(0.14, -0.02, 0.0);

    snoutFrame.rotate(g_snot, 0, 0, 0.5); 

    // Snout
    const snoutM = new Matrix4(snoutFrame);
    snoutM.scale(0.10, 0.06, 0.08);
    drawCube(snoutM, C_SNOOT);
    //cover snot 
    const snoutMM = new Matrix4(snoutFrame);
    snoutMM.rotate(180, 0, 1, 0);   // X axis
    snoutMM.scale(0.10, 0.06, 0.08);
    drawCube(snoutMM, C_SNOOT);

    //eyes  - Non-cube primitive
    const C_EYE_PUPIL = [0.05, 0.05, 0.05, 1.0];

    const leftEyeFrame = new Matrix4(headFrame);
    leftEyeFrame.translate(0.1, 0.04, 0.12); 

    const rightEyeFrame = new Matrix4(headFrame);
    rightEyeFrame.translate(0.07, 0.02, -0.06);


    // eyes
    const leftPupil = new Matrix4(leftEyeFrame);
    leftPupil.translate(0.03, 0.02, -0.07);   
    leftPupil.scale(0.012, 0.012, 0.012);
    // drawSphere(leftPupil, C_EYE_PUPIL);

    const rightPupil = new Matrix4(rightEyeFrame);
    rightPupil.translate(0.06, 0.035, -0.03);
    rightPupil.scale(0.012, 0.012, 0.012);
    // drawSphere(rightPupil, C_EYE_PUPIL);
}
