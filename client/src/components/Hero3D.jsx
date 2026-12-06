import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Hero 3D scene: a slowly turning golden armillary sphere (nested fine
 * rings with drifting pearl markers) inside a dust field. Pointer + scroll
 * parallax, WebGL-safe.
 */
export default function Hero3D() {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      // No WebGL (or blocked) — the CSS hero backdrop is enough.
      return;
    }

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearAlpha(0);
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x08272c, 0.05);

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 80);
    camera.position.set(0, 0.4, 8.6);

    // Soft ivory ambient, a golden key light and a deep teal rim light.
    scene.add(new THREE.AmbientLight(0xfcfaf6, 0.55));

    const warm = new THREE.PointLight(0xffd9a8, 150, 40, 2);
    warm.position.set(4.4, 3.4, 5.2);
    scene.add(warm);

    const cool = new THREE.PointLight(0x2f8f9c, 82, 40, 2);
    cool.position.set(-5.4, -2.4, 3.4);
    scene.add(cool);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xd9b884,
      metalness: 0.94,
      roughness: 0.16,
      emissive: 0x4a3a18,
      emissiveIntensity: 0.6,
    });

    const pearlMat = new THREE.MeshStandardMaterial({
      color: 0xf6e9cd,
      metalness: 0.8,
      roughness: 0.22,
      emissive: 0x6b5320,
      emissiveIntensity: 0.55,
    });

    const group = new THREE.Group();
    // Sit the sculpture to the right of the headline on wide screens.
    group.position.set(2.45, 0.1, 0);
    group.scale.setScalar(0.9);
    scene.add(group);

    // Slowly revolving sculpture inside the parallax group.
    const sculpture = new THREE.Group();
    group.add(sculpture);

    // Armillary rings: fine golden circles at varied angles.
    const rings = [];
    [
      { r: 2.42, tube: 0.008, rx: 1.5708, ry: 0, rz: 0, spin: 0.1 },
      { r: 2.32, tube: 0.008, rx: 0, ry: 0, rz: 0, spin: -0.14 },
      { r: 2.32, tube: 0.008, rx: 0, ry: 1.5708, rz: 0, spin: 0.12 },
      { r: 2.12, tube: 0.009, rx: 0.62, ry: 0.42, rz: 0, spin: -0.2 },
      { r: 2.12, tube: 0.009, rx: -0.62, ry: 0.42, rz: 0, spin: 0.24 },
      { r: 1.78, tube: 0.01, rx: 1.05, ry: 0.9, rz: 0, spin: -0.3 },
      { r: 1.42, tube: 0.011, rx: 0.3, ry: 1.1, rz: 0, spin: 0.36 },
    ].forEach(({ r, tube, rx, ry, rz, spin }) => {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 240), ringMat);
      mesh.rotation.set(rx, ry, rz);
      mesh.userData.spin = spin;
      rings.push(mesh);
      sculpture.add(mesh);
    });

    // Faint glowing core at the centre of the sphere.
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 32, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf0dcb4,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sculpture.add(core);

    // Pearl markers drifting along thin orbits.
    const pearls = [];
    [
      { r: 2.42, tilt: 1.5708, yaw: 0, size: 0.055, speed: 0.35, offset: 0 },
      { r: 2.32, tilt: 0, yaw: 0, size: 0.045, speed: -0.28, offset: 2.1 },
      { r: 2.12, tilt: 0.62, yaw: 0.42, size: 0.05, speed: 0.42, offset: 4.2 },
      { r: 1.78, tilt: 1.05, yaw: 0.9, size: 0.04, speed: -0.5, offset: 1.3 },
    ].forEach(({ r, tilt, yaw, size, speed, offset }) => {
      const pivot = new THREE.Group();
      pivot.rotation.set(tilt, yaw, 0);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(size, 18, 18), pearlMat);
      pearl.position.x = r;
      pivot.add(pearl);
      pivot.userData = { speed, offset };
      pearls.push(pivot);
      sculpture.add(pivot);
    });

    // Fine dust field.
    const count = 540;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const radius = 4.2 + Math.random() * 6.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.62;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({
        color: 0xe8d7b8,
        size: 0.03,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    scene.add(particles);

    // Sizing
    const resize = () => {
      const width = mount.clientWidth || 1;
      const height = mount.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      // Wide screens: sculpture sits right of the copy. Narrow: lower & smaller.
      const narrow = width < 980;
      group.position.set(narrow ? 0.4 : 3.05, narrow ? -1.55 : 0.05, 0);
      group.scale.setScalar(narrow ? 0.68 : 0.76);
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    // Pointer + scroll parallax
    const pointer = { x: 0, y: 0 };
    const smooth = { x: 0, y: 0 };
    let scrollY = 0;

    const onPointerMove = (event) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onScroll = () => {
      scrollY = window.scrollY || 0;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    let frame = 0;
    let running = true;
    const clock = new THREE.Clock();

    const onVisibility = () => {
      running = document.visibilityState === "visible";
      if (running) loop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const loop = () => {
      if (!running) return;
      frame = requestAnimationFrame(loop);

      const t = clock.getElapsedTime();

      if (!reduceMotion) {
        // Slow, stately revolution of the whole armillary.
        sculpture.rotation.y = t * 0.11;
        sculpture.rotation.x = Math.sin(t * 0.14) * 0.07;

        rings.forEach((ring, index) => {
          ring.rotation.z = t * ring.userData.spin + index * 0.4;
        });

        pearls.forEach((pivot) => {
          pivot.rotation.z = t * pivot.userData.speed + pivot.userData.offset;
        });

        particles.rotation.y = t * 0.02;

        smooth.x += (pointer.x - smooth.x) * 0.045;
        smooth.y += (pointer.y - smooth.y) * 0.045;

        group.rotation.y = smooth.x * 0.26;
        group.rotation.x = -smooth.y * 0.14 + Math.sin(t * 0.22) * 0.03;
        camera.position.x = smooth.x * 0.55;
        camera.position.y = 0.4 - smooth.y * 0.4;
        camera.position.z = 8.6 + Math.min(scrollY * 0.0016, 1.6);
        camera.lookAt(0.55, 0, 0);
        warm.position.x = 4.4 + Math.sin(t * 0.5) * 1.4;
      }

      renderer.render(scene, camera);
    };

    if (reduceMotion) {
      renderer.render(scene, camera);
    } else {
      loop();
    }

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);

      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  return <div className="hero__canvas" ref={mountRef} aria-hidden="true" />;
}
