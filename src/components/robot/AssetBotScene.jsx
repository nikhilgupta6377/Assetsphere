import { jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { botAudio } from "./soundEffects.js";
const AssetBotScene = ({
  animationState,
  onBotClick,
  isHovered = false
}) => {
  const mountRef = useRef(null);
  const stateRef = useRef(animationState);
  stateRef.current = animationState;
  const isHoveredRef = useRef(isHovered);
  isHoveredRef.current = isHovered;
  const mouseNormRef = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const handleMouseMove = (e) => {
      mouseNormRef.current = {
        x: e.clientX / window.innerWidth * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1
      };
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement("canvas").getContext("webgl2");
        if (!gl) return true;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();
    const width = container.clientWidth || 130;
    const height = container.clientHeight || 130;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
    camera.position.set(0, 0.2, 4.4);
    camera.lookAt(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);
    const ambientLight = new THREE.AmbientLight(16777215, 0.85);
    scene.add(ambientLight);
    const hemiLight = new THREE.HemisphereLight(14742270, 1976635, 1.2);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(16777215, 2.2);
    keyLight.position.set(3, 4, 3.5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(3718648, 1.4);
    fillLight.position.set(-3, 1, 2);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(165063, 2);
    rimLight.position.set(0, -2, -3);
    scene.add(rimLight);
    const eyeCanvas = document.createElement("canvas");
    eyeCanvas.width = 256;
    eyeCanvas.height = 128;
    const eyeCtx = eyeCanvas.getContext("2d");
    const eyeTexture = new THREE.CanvasTexture(eyeCanvas);
    eyeTexture.colorSpace = THREE.SRGBColorSpace;
    let blinkProgress = 0;
    let isBlinking = false;
    let nextBlinkTime = 2.5;
    function renderEyes(state, blink, lookingOffset) {
      eyeCtx.clearRect(0, 0, 256, 128);
      eyeCtx.fillStyle = "#050811";
      eyeCtx.fillRect(0, 0, 256, 128);
      const leftX = 85 + lookingOffset.x * 12;
      const rightX = 171 + lookingOffset.x * 12;
      const eyeY = 64 - lookingOffset.y * 10;
      eyeCtx.shadowBlur = 16;
      eyeCtx.shadowColor = "#38bdf8";
      eyeCtx.fillStyle = "#38bdf8";
      eyeCtx.strokeStyle = "#38bdf8";
      eyeCtx.lineWidth = 10;
      eyeCtx.lineCap = "round";
      if (state === "sleeping") {
        eyeCtx.beginPath();
        eyeCtx.moveTo(leftX - 22, eyeY + 6);
        eyeCtx.lineTo(leftX + 22, eyeY + 6);
        eyeCtx.stroke();
        eyeCtx.beginPath();
        eyeCtx.moveTo(rightX - 22, eyeY + 6);
        eyeCtx.lineTo(rightX + 22, eyeY + 6);
        eyeCtx.stroke();
      } else if (state === "happy" || state === "excited") {
        eyeCtx.beginPath();
        eyeCtx.arc(leftX, eyeY + 12, 20, Math.PI * 1.15, Math.PI * 1.85, false);
        eyeCtx.stroke();
        eyeCtx.beginPath();
        eyeCtx.arc(rightX, eyeY + 12, 20, Math.PI * 1.15, Math.PI * 1.85, false);
        eyeCtx.stroke();
      } else if (state === "alert") {
        eyeCtx.lineWidth = 6;
        eyeCtx.beginPath();
        eyeCtx.arc(leftX, eyeY, 24, 0, Math.PI * 2);
        eyeCtx.stroke();
        eyeCtx.beginPath();
        eyeCtx.arc(leftX, eyeY, 8, 0, Math.PI * 2);
        eyeCtx.fill();
        eyeCtx.beginPath();
        eyeCtx.arc(rightX, eyeY, 24, 0, Math.PI * 2);
        eyeCtx.stroke();
        eyeCtx.beginPath();
        eyeCtx.arc(rightX, eyeY, 8, 0, Math.PI * 2);
        eyeCtx.fill();
      } else {
        const eyeHeight = Math.max(3, 36 * (1 - blink));
        const eyeWidth = 26;
        const drawPill = (cx, cy, w, h) => {
          eyeCtx.beginPath();
          eyeCtx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
          eyeCtx.fill();
          if (h > 15) {
            eyeCtx.fillStyle = "#ffffff";
            eyeCtx.beginPath();
            eyeCtx.arc(cx - 3, cy - 4, 4, 0, Math.PI * 2);
            eyeCtx.fill();
            eyeCtx.fillStyle = "#38bdf8";
          }
        };
        drawPill(leftX, eyeY, eyeWidth, eyeHeight);
        drawPill(rightX, eyeY, eyeWidth, eyeHeight);
      }
      eyeTexture.needsUpdate = true;
    }
    const whiteBodyMat = new THREE.MeshStandardMaterial({
      color: 16317180,
      metalness: 0.25,
      roughness: 0.2,
      envMapIntensity: 1
    });
    const blueAccentMat = new THREE.MeshStandardMaterial({
      color: 165063,
      metalness: 0.5,
      roughness: 0.25
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 14870768,
      metalness: 0.9,
      roughness: 0.15
    });
    const visorMat = new THREE.MeshStandardMaterial({
      map: eyeTexture,
      roughness: 0.1,
      metalness: 0.3,
      emissive: 3718648,
      emissiveMap: eyeTexture,
      emissiveIntensity: 0.85
    });
    const glowCoreMat = new THREE.MeshStandardMaterial({
      color: 959977,
      emissive: 3718648,
      emissiveIntensity: 1.6,
      roughness: 0.2,
      metalness: 0.5
    });
    const thrusterGlowMat = new THREE.MeshBasicMaterial({
      color: 3718648,
      transparent: true,
      opacity: 0.7
    });
    const robotRoot = new THREE.Group();
    scene.add(robotRoot);
    const torsoGroup = new THREE.Group();
    robotRoot.add(torsoGroup);
    const torsoGeo = new THREE.CapsuleGeometry(0.55, 0.65, 16, 24);
    const torsoMesh = new THREE.Mesh(torsoGeo, whiteBodyMat);
    torsoGroup.add(torsoMesh);
    const sideAccentGeo = new THREE.BoxGeometry(0.1, 0.45, 0.3);
    const leftSideAccent = new THREE.Mesh(sideAccentGeo, blueAccentMat);
    leftSideAccent.position.set(-0.52, 0, 0);
    torsoGroup.add(leftSideAccent);
    const rightSideAccent = new THREE.Mesh(sideAccentGeo, blueAccentMat);
    rightSideAccent.position.set(0.52, 0, 0);
    torsoGroup.add(rightSideAccent);
    const coreRimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.08, 24);
    coreRimGeo.rotateX(Math.PI / 2);
    const coreRim = new THREE.Mesh(coreRimGeo, chromeMat);
    coreRim.position.set(0, 0.15, 0.5);
    torsoGroup.add(coreRim);
    const coreDiscGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.09, 24);
    coreDiscGeo.rotateX(Math.PI / 2);
    const coreDisc = new THREE.Mesh(coreDiscGeo, glowCoreMat);
    coreDisc.position.set(0, 0.15, 0.51);
    torsoGroup.add(coreDisc);
    const neckGeo = new THREE.CylinderGeometry(0.3, 0.35, 0.16, 20);
    const neckMesh = new THREE.Mesh(neckGeo, chromeMat);
    neckMesh.position.set(0, 0.65, 0);
    torsoGroup.add(neckMesh);
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.9, 0);
    torsoGroup.add(headGroup);
    const headGeo = new THREE.SphereGeometry(0.62, 32, 24);
    headGeo.scale(1, 0.92, 0.95);
    const headMesh = new THREE.Mesh(headGeo, whiteBodyMat);
    headGroup.add(headMesh);
    const visorGeo = new THREE.SphereGeometry(0.58, 32, 20, 0, Math.PI, 0, Math.PI);
    visorGeo.scale(0.85, 0.65, 0.45);
    const visorMesh = new THREE.Mesh(visorGeo, visorMat);
    visorMesh.position.set(0, 0.04, 0.42);
    headGroup.add(visorMesh);
    const antennaStemGeo = new THREE.CylinderGeometry(0.025, 0.035, 0.35, 12);
    const antennaStem = new THREE.Mesh(antennaStemGeo, chromeMat);
    antennaStem.position.set(0, 0.72, 0);
    headGroup.add(antennaStem);
    const antennaTipGeo = new THREE.SphereGeometry(0.09, 16, 16);
    const antennaTip = new THREE.Mesh(antennaTipGeo, glowCoreMat);
    antennaTip.position.set(0, 0.92, 0);
    headGroup.add(antennaTip);
    const earGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.12, 20);
    earGeo.rotateZ(Math.PI / 2);
    const leftEar = new THREE.Mesh(earGeo, blueAccentMat);
    leftEar.position.set(-0.62, 0.05, 0);
    headGroup.add(leftEar);
    const rightEar = new THREE.Mesh(earGeo, blueAccentMat);
    rightEar.position.set(0.62, 0.05, 0);
    headGroup.add(rightEar);
    const earRingGeo = new THREE.TorusGeometry(0.14, 0.025, 12, 24);
    earRingGeo.rotateY(Math.PI / 2);
    const leftEarRing = new THREE.Mesh(earRingGeo, chromeMat);
    leftEarRing.position.set(-0.68, 0.05, 0);
    headGroup.add(leftEarRing);
    const rightEarRing = new THREE.Mesh(earRingGeo, chromeMat);
    rightEarRing.position.set(0.68, 0.05, 0);
    headGroup.add(rightEarRing);
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.65, 0.25, 0);
    torsoGroup.add(leftArmGroup);
    const shoulderGeo = new THREE.SphereGeometry(0.14, 16, 16);
    const leftShoulder = new THREE.Mesh(shoulderGeo, chromeMat);
    leftArmGroup.add(leftShoulder);
    const armGeo = new THREE.CapsuleGeometry(0.09, 0.32, 12, 16);
    const leftArm = new THREE.Mesh(armGeo, whiteBodyMat);
    leftArm.position.set(-0.06, -0.22, 0);
    leftArm.rotation.z = 0.2;
    leftArmGroup.add(leftArm);
    const handGeo = new THREE.SphereGeometry(0.1, 16, 16);
    const leftHand = new THREE.Mesh(handGeo, blueAccentMat);
    leftHand.position.set(-0.12, -0.45, 0);
    leftArmGroup.add(leftHand);
    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.65, 0.25, 0);
    torsoGroup.add(rightArmGroup);
    const rightShoulder = new THREE.Mesh(shoulderGeo, chromeMat);
    rightArmGroup.add(rightShoulder);
    const rightArm = new THREE.Mesh(armGeo, whiteBodyMat);
    rightArm.position.set(0.06, -0.22, 0);
    rightArm.rotation.z = -0.2;
    rightArmGroup.add(rightArm);
    const rightHand = new THREE.Mesh(handGeo, blueAccentMat);
    rightHand.position.set(0.12, -0.45, 0);
    rightArmGroup.add(rightHand);
    const thrusterBase = new THREE.Group();
    thrusterBase.position.set(0, -0.65, 0);
    torsoGroup.add(thrusterBase);
    const ring1Geo = new THREE.TorusGeometry(0.36, 0.06, 16, 32);
    ring1Geo.rotateX(Math.PI / 2);
    const ring1 = new THREE.Mesh(ring1Geo, blueAccentMat);
    thrusterBase.add(ring1);
    const ring2Geo = new THREE.TorusGeometry(0.24, 0.045, 16, 32);
    ring2Geo.rotateX(Math.PI / 2);
    const ring2 = new THREE.Mesh(ring2Geo, chromeMat);
    ring2.position.set(0, -0.08, 0);
    thrusterBase.add(ring2);
    const plasmaGeo = new THREE.ConeGeometry(0.26, 0.45, 20, 1, true);
    plasmaGeo.rotateX(Math.PI);
    const plasma = new THREE.Mesh(plasmaGeo, thrusterGlowMat);
    plasma.position.set(0, -0.28, 0);
    thrusterBase.add(plasma);
    const shadowGeo = new THREE.PlaneGeometry(1.6, 1.6);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext("2d");
    const grad = sCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(15, 23, 42, 0.45)");
    grad.addColorStop(0.5, "rgba(15, 23, 42, 0.18)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0)");
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.set(0, -1.5, 0);
    scene.add(shadowMesh);
    const raycaster = new THREE.Raycaster();
    const clickMouse = new THREE.Vector2();
    const handleCanvasClick = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      clickMouse.x = (e.clientX - rect.left) / rect.width * 2 - 1;
      clickMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(clickMouse, camera);
      const intersects = raycaster.intersectObjects(torsoGroup.children, true);
      if (intersects.length > 0 || Math.hypot(clickMouse.x, clickMouse.y) < 0.9) {
        botAudio.playClick();
        if (onBotClick) onBotClick();
      }
    };
    renderer.domElement.addEventListener("click", handleCanvasClick);
    let clock = new THREE.Clock();
    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.1);
      const time = clock.getElapsedTime();
      const currentAnim = stateRef.current;
      nextBlinkTime -= delta;
      if (nextBlinkTime <= 0) {
        isBlinking = true;
        blinkProgress += delta * 12;
        if (blinkProgress >= 1) {
          isBlinking = false;
          blinkProgress = 0;
          nextBlinkTime = 2.5 + Math.random() * 3.5;
        }
      }
      const lookOffset = {
        x: THREE.MathUtils.damp(0, mouseNormRef.current.x * 0.8, 4, delta),
        y: THREE.MathUtils.damp(0, mouseNormRef.current.y * 0.8, 4, delta)
      };
      renderEyes(currentAnim, isBlinking ? Math.sin(blinkProgress * Math.PI) : 0, lookOffset);
      const pulseSpeed = currentAnim === "alert" ? 8 : currentAnim === "happy" ? 5 : 2.5;
      const pulseVal = (Math.sin(time * pulseSpeed) + 1) * 0.5;
      glowCoreMat.emissiveIntensity = 1.2 + pulseVal * 0.8;
      thrusterGlowMat.opacity = 0.5 + pulseVal * 0.35;
      ring1.rotation.z += delta * 1.5;
      ring2.rotation.z -= delta * 1.8;
      let floatAmp = 0.08;
      let floatSpeed = 2.4;
      let bobOffset = 0;
      if (currentAnim === "sleeping") {
        floatAmp = 0.03;
        floatSpeed = 1.2;
      } else if (currentAnim === "happy" || currentAnim === "excited") {
        floatAmp = 0.15;
        floatSpeed = 6;
        bobOffset = Math.abs(Math.sin(time * 6)) * 0.08;
      }
      const floatY = Math.sin(time * floatSpeed) * floatAmp + bobOffset;
      torsoGroup.position.y = THREE.MathUtils.damp(torsoGroup.position.y, floatY, 8, delta);
      const shadowScale = 1 - floatY * 0.6;
      shadowMesh.scale.set(shadowScale, shadowScale, shadowScale);
      const targetTorsoRotY = mouseNormRef.current.x * 0.25;
      const targetTorsoRotX = -mouseNormRef.current.y * 0.15;
      torsoGroup.rotation.y = THREE.MathUtils.damp(torsoGroup.rotation.y, targetTorsoRotY, 5, delta);
      torsoGroup.rotation.x = THREE.MathUtils.damp(torsoGroup.rotation.x, targetTorsoRotX, 5, delta);
      let targetHeadRotY = mouseNormRef.current.x * 0.45;
      let targetHeadRotX = -mouseNormRef.current.y * 0.35;
      let targetHeadRotZ = 0;
      if (currentAnim === "thinking") {
        targetHeadRotZ = 0.22;
        targetHeadRotX = -0.15;
      } else if (currentAnim === "sleeping") {
        targetHeadRotX = 0.28;
        targetHeadRotZ = 0.08;
      } else if (currentAnim === "greeting") {
        targetHeadRotY += Math.sin(time * 3) * 0.12;
      }
      headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, targetHeadRotY, 6, delta);
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, targetHeadRotX, 6, delta);
      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, targetHeadRotZ, 6, delta);
      if (currentAnim === "greeting") {
        const waveAngle = Math.sin(time * 8) * 0.35;
        rightArmGroup.rotation.z = THREE.MathUtils.damp(rightArmGroup.rotation.z, 2.2 + waveAngle, 10, delta);
        rightArmGroup.rotation.x = THREE.MathUtils.damp(rightArmGroup.rotation.x, 0.4, 8, delta);
      } else if (currentAnim === "happy" || currentAnim === "excited") {
        const celebrateWave = Math.sin(time * 7) * 0.25;
        rightArmGroup.rotation.z = THREE.MathUtils.damp(rightArmGroup.rotation.z, 2 + celebrateWave, 10, delta);
        leftArmGroup.rotation.z = THREE.MathUtils.damp(leftArmGroup.rotation.z, -2 - celebrateWave, 10, delta);
      } else {
        rightArmGroup.rotation.z = THREE.MathUtils.damp(rightArmGroup.rotation.z, 0, 6, delta);
        rightArmGroup.rotation.x = THREE.MathUtils.damp(rightArmGroup.rotation.x, 0, 6, delta);
        leftArmGroup.rotation.z = THREE.MathUtils.damp(leftArmGroup.rotation.z, 0, 6, delta);
      }
      renderer.render(scene, camera);
    };
    animate();
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("click", handleCanvasClick);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      [
        torsoGeo,
        sideAccentGeo,
        coreRimGeo,
        coreDiscGeo,
        neckGeo,
        headGeo,
        visorGeo,
        antennaStemGeo,
        antennaTipGeo,
        earGeo,
        earRingGeo,
        shoulderGeo,
        armGeo,
        handGeo,
        ring1Geo,
        ring2Geo,
        plasmaGeo,
        shadowGeo
      ].forEach((g) => g.dispose());
      [
        whiteBodyMat,
        blueAccentMat,
        chromeMat,
        visorMat,
        glowCoreMat,
        thrusterGlowMat,
        shadowMat
      ].forEach((m) => m.dispose());
      eyeTexture.dispose();
      shadowTex.dispose();
      renderer.dispose();
    };
  }, [onBotClick]);
  return /* @__PURE__ */ jsx(
    "div",
    {
      ref: mountRef,
      className: "w-full h-full cursor-pointer select-none transition-transform duration-300 active:scale-95",
      style: { touchAction: "none" },
      title: "Click to interact with ASSET-BOT"
    }
  );
};
export {
  AssetBotScene
};
