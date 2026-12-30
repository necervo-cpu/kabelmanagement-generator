import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type CameraPreset = 'iso' | 'top' | 'front' | 'reset';

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else {
        mat.dispose();
      }
    } else if (obj instanceof THREE.GridHelper) {
      obj.geometry.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else {
        mat.dispose();
      }
    }
  });
}

export class ViewportController {
  private readonly canvas: HTMLCanvasElement;
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly resizeObserver: ResizeObserver;
  private currentGroup: THREE.Group | null = null;
  private rafId = 0;
  private currentPreset: CameraPreset = 'iso';

  private readonly onOrientationChange = (): void => {
    window.setTimeout(() => this.resize(), 120);
  };

  constructor(canvas: HTMLCanvasElement, container: HTMLElement) {
    this.canvas = canvas;
    this.container = container;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 2500);
    this.camera.position.set(220, 190, 260);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxDistance = 1200;
    this.controls.minDistance = 40;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.target.set(0, 18, 0);

    this.setupLights();
    this.syncThemeBackground();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    window.addEventListener('orientationchange', this.onOrientationChange);
    this.resize();
    this.startLoop();
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x3a3a42, 1.05);
    hemi.position.set(0, 300, 0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(200, 320, 180);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 20;
    keyLight.shadow.camera.far = 900;
    const d = 180;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.45);
    fillLight.position.set(-180, 140, -160);
    this.scene.add(fillLight);
  }

  syncThemeBackground(): void {
    const raw = getComputedStyle(document.documentElement)
      .getPropertyValue('--hp-viewport-bg')
      .trim();
    const fallback = document.documentElement.getAttribute('data-hp-theme') === 'light'
      ? '#ededed'
      : '#101012';
    this.scene.background = new THREE.Color(raw || fallback);
  }

  setSceneGroup(group: THREE.Group, refitCamera = false): void {
    if (this.currentGroup) {
      this.scene.remove(this.currentGroup);
      disposeObject3D(this.currentGroup);
    }
    this.currentGroup = group;
    this.scene.add(group);
    if (refitCamera) {
      this.applyCameraPreset(this.currentPreset);
    }
  }

  getCurrentGroup(): THREE.Group | null {
    return this.currentGroup;
  }

  applyCameraPreset(preset: CameraPreset): void {
    this.currentPreset = preset === 'reset' ? 'iso' : preset;
    const box = this.currentGroup
      ? new THREE.Box3().setFromObject(this.currentGroup)
      : new THREE.Box3(new THREE.Vector3(-127, 0, -127), new THREE.Vector3(127, 50, 127));
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 80);
    const dist = maxDim * 1.45;

    this.controls.target.copy(center);
    if (this.currentPreset === 'top') {
      this.camera.position.set(center.x, center.y + dist * 1.15, center.z + 0.01);
    } else if (this.currentPreset === 'front') {
      this.camera.position.set(center.x, center.y + maxDim * 0.25, center.z + dist);
    } else {
      this.camera.position.set(center.x + dist * 0.72, center.y + dist * 0.65, center.z + dist * 0.85);
    }
    this.controls.update();
  }

  forceResize(): void {
    this.resize();
  }

  private resize(): void {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private startLoop(): void {
    const tick = (): void => {
      this.rafId = window.requestAnimationFrame(tick);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }

  dispose(): void {
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('orientationchange', this.onOrientationChange);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    if (this.currentGroup) {
      disposeObject3D(this.currentGroup);
    }
    this.renderer.dispose();
  }
}
