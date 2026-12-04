import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Hero 3D scene: champagne-gold orbit rings, a slowly turning knot and
 * a drifting particle field. Pointer + scroll parallax, WebGL-safe.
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
    scene.fog = new THREE.FogExp2(0x08080b, 0.05);

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 80);
    camera.position.set(0, 0.4, 8.6);

    scene.add(new THREE.AmbientLight(0xfff0d6, 0.55));

    const warm = new THREE.PointLight(0xffd99a, 140, 40, 2);
    warm.position.set(4.4, 3.4, 5.2);
    scene.add(warm);

    const cool = new THREE.PointLight(0x8f7dff, 70, 40, 2);
    cool.position.set(-5.4, -2.4, 3.4);
    scene.add(cool);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe6c583,
      metalness: 0.72,
      roughness: 0.26,
      emissive: 0x241a08,
      emissiveIntensity: 0.75,
    });

    const group = new THREE.Group();
    // Sit the sculpture to the right of the headline on wide screens.
    group.position.set(2.45, 0.1, 0);
    group.scale.setScalar(0.9);
    scene.add(group);

    // Three orbit rings
    const rings = [];
    [
      { r: 2.5, tilt: 0.5, spin: 0.28 },
      { r: 2.05, tilt: -0.85, spin: -0.34 },
      { r: 1.6, tilt: 1.2, spin: 0.42 },
    ].forEach(({ r, tilt, spin }) => {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.011, 8, 220),
        new THREE.MeshStandardMaterial({
          color: 0xf0d9a5,
          metalness: 0.9,
          roughness: 0.18,
          emissive: 0x5a4520,
          emissiveIntensity: 0.9,
        }),
      );
      mesh.rotation.x = tilt;
      mesh.rotation.y = tilt * 0.6;
      mesh.userData.spin = spin;
      rings.push(mesh);
      group.add(mesh);
    });

    // Central knot
    const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.92, 0.2, 190, 26), goldMat);
    group.add(knot);

    // Faint wire sphere around everything
    const sphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.35, 1),
      new THREE.MeshBasicMaterial({
        color: 0xc8a45d,
        wireframe: true,
        transparent: true,
        opacity: 0.11,
      }),
    );
    sphere.rotation.set(0.4, 0.2, 0);
    group.add(sphere);

    // Particle field
    const count = 620;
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
        color: 0xf3dfb0,
        size: 0.035,
        transparent: true,
        opacity: 0.72,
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
        knot.rotation.x = t * 0.28;
        knot.rotation.y = t * 0.19;

        rings.forEach((ring, index) => {
          ring.rotation.z = t * ring.userData.spin + index;
          ring.rotation.y = Math.sin(t * 0.3 + index) * 0.35;
        });

        sphere.rotation.y = t * 0.045;
        sphere.rotation.x = 0.4 + Math.sin(t * 0.18) * 0.08;

        particles.rotation.y = t * 0.022;

        smooth.x += (pointer.x - smooth.x) * 0.045;
        smooth.y += (pointer.y - smooth.y) * 0.045;

        group.rotation.y = smooth.x * 0.28;
        group.rotation.x = -smooth.y * 0.16 + Math.sin(t * 0.22) * 0.03;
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
