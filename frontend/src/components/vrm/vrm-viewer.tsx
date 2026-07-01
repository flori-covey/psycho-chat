"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRM, VRMLoaderPlugin } from "@pixiv/three-vrm";
import { VRMAnimationLoaderPlugin, createVRMAnimationClip } from "@pixiv/three-vrm-animation";

import type { VrmAsset } from "@/types";

export type AvatarAnimationState = "idle" | "thinking" | "happy" | "sad" | "surprised" | "blush";

const ANIMATION_MAP: Record<AvatarAnimationState, string> = {
  idle: "/animations/relaxed.vrma",
  thinking: "/animations/thinking.vrma",
  happy: "/animations/jump.vrma",
  sad: "/animations/sad.vrma",
  surprised: "/animations/surprised.vrma",
  blush: "/animations/blush.vrma",
};

const IDLE_ALT = "/animations/lookaround.vrma";

export function VrmViewer({
  asset,
  animationState = "idle",
  hasAssets,
}: {
  asset: VrmAsset | null;
  animationState?: AvatarAnimationState;
  hasAssets: boolean;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const vrmRef = useRef<VRM | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const currentActionRef = useRef<THREE.AnimationAction | null>(null);
  const animCacheRef = useRef<Map<string, THREE.AnimationClip>>(new Map());
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loadError, setLoadError] = useState("");
  const [vrmLoaded, setVrmLoaded] = useState(false);
  const disposedRef = useRef(false);

  useEffect(() => {
    if (!mountRef.current || !asset?.file_path) return;

    disposedRef.current = false;
    setVrmLoaded(false);
    setLoadError("");

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#020617");

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 1000);
    camera.position.set(0, 1.4, 2.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, 420);
    mountRef.current.innerHTML = "";
    mountRef.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.2, 0);
    controls.update();

    const light = new THREE.DirectionalLight(0xffffff, 1.2);
    light.position.set(1, 1, 1);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xffffff, 0.7));

    let animationFrame = 0;

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      asset.file_path,
      (gltf) => {
        if (disposedRef.current) return;
        const vrm = gltf.userData.vrm as VRM;
        vrmRef.current = vrm;
        scene.add(vrm.scene);
        const mixer = new THREE.AnimationMixer(vrm.scene);
        mixerRef.current = mixer;
        setVrmLoaded(true);
      },
      undefined,
      () => {
        if (!disposedRef.current) {
          setLoadError("VRM 模型加载失败，请检查资源路径");
        }
      }
    );

    const clock = new THREE.Clock();
    const animate = () => {
      animationFrame = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      mixerRef.current?.update(delta);
      vrmRef.current?.update(delta);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposedRef.current = true;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);

      // Dispose VRM resources
      if (vrmRef.current) {
        vrmRef.current.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((mat) => mat.dispose());
            } else {
              obj.material?.dispose();
            }
          }
        });
      }

      vrmRef.current = null;
      mixerRef.current = null;
      currentActionRef.current = null;
      cancelAnimationFrame(animationFrame);
      renderer.dispose();
      controls.dispose();
      mountRef.current?.replaceChildren();
    };
  }, [asset]);

  useEffect(() => {
    if (!vrmLoaded || !vrmRef.current || !mixerRef.current) return;

    const vrm = vrmRef.current;
    const mixer = mixerRef.current;

    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }

    const playClip = (clip: THREE.AnimationClip, loop = true) => {
      if (currentActionRef.current) {
        currentActionRef.current.fadeOut(0.3);
      }
      const action = mixer.clipAction(clip);
      action.reset();
      action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      action.clampWhenFinished = !loop;
      action.fadeIn(0.3).play();
      currentActionRef.current = action;
    };

    const loadAndPlay = async (url: string, loop = true) => {
      try {
        const cached = animCacheRef.current.get(url);
        if (cached) {
          playClip(cached, loop);
          return;
        }

        const loader = new GLTFLoader();
        loader.register((parser) => new VRMAnimationLoaderPlugin(parser));

        const gltf = await loader.loadAsync(url);
        const vrmAnimation = gltf.userData.vrmAnimations?.[0];
        if (!vrmAnimation) {
          console.warn("No VRM animation found in:", url);
          return;
        }

        const clip = createVRMAnimationClip(vrmAnimation, vrm);
        animCacheRef.current.set(url, clip);
        if (!disposedRef.current) {
          playClip(clip, loop);
        }
      } catch (err) {
        console.warn("VRMA load failed:", url, err);
      }
    };

    const startIdleCycle = () => {
      loadAndPlay(ANIMATION_MAP.idle, true);
      const scheduleAlt = () => {
        idleTimerRef.current = setTimeout(async () => {
          if (disposedRef.current) return;
          await loadAndPlay(IDLE_ALT, false);
          idleTimerRef.current = setTimeout(() => {
            if (disposedRef.current) return;
            loadAndPlay(ANIMATION_MAP.idle, true);
            scheduleAlt();
          }, 4000);
        }, 8000);
      };
      scheduleAlt();
    };

    if (animationState === "idle") {
      startIdleCycle();
    } else {
      const url = ANIMATION_MAP[animationState];
      loadAndPlay(url, true);
    }
  }, [animationState, vrmLoaded]);

  const statusText = loadError || (hasAssets ? `当前动画：${animationState}` : "当前还没有可用的 VRM 资源");

  return (
    <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
      <div>
        <h2 className="text-lg font-semibold">VRM 虚拟角色</h2>
        <p className="text-sm text-slate-400">动画状态：{animationState}</p>
      </div>
      {asset?.file_path ? (
        <div ref={mountRef} className="h-[420px] w-full overflow-hidden rounded-xl bg-slate-950" />
      ) : (
        <div className="flex h-[420px] w-full items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950 px-6 text-center text-sm text-slate-400">
          {hasAssets ? "VRM 资源缺少可访问路径" : "还没有配置 VRM 模型。需要先上传 .vrm 文件并创建对应资源记录。"}
        </div>
      )}
      <div className={`text-sm ${loadError ? "text-red-300" : "text-slate-400"}`}>{statusText}</div>
    </div>
  );
}
