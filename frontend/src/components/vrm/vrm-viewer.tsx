"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRM, VRMExpressionPresetName, VRMLoaderPlugin } from "@pixiv/three-vrm";

import type { VrmAsset } from "@/types";

const expressionMap: Record<string, VRMExpressionPresetName> = {
  neutral: "neutral",
  thinking: "surprised",
  warm: "happy",
  supportive: "relaxed",
};

export function VrmViewer({
  asset,
  expression = "neutral",
  hasAssets,
}: {
  asset: VrmAsset | null;
  expression?: string;
  hasAssets: boolean;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const vrmRef = useRef<VRM | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!mountRef.current || !asset?.file_path) {
      return;
    }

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
    let disposed = false;

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));
    loader.load(
      asset.file_path,
      (gltf) => {
        if (disposed) {
          return;
        }

        const vrm = gltf.userData.vrm as VRM;
        vrmRef.current = vrm;
        scene.add(vrm.scene);
      },
      undefined,
      () => {
        if (!disposed) {
          setLoadError("VRM 资源加载失败，请检查资源路径是否有效");
        }
      }
    );

    const clock = new THREE.Clock();
    const animate = () => {
      animationFrame = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      vrmRef.current?.update(delta);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      vrmRef.current = null;
      cancelAnimationFrame(animationFrame);
      renderer.dispose();
      controls.dispose();
      mountRef.current?.replaceChildren();
    };
  }, [asset]);

  useEffect(() => {
    const preset = expressionMap[expression] || "neutral";
    const vrm = vrmRef.current;
    if (!vrm?.expressionManager) return;

    vrm.expressionManager.setValue("neutral", 0);
    vrm.expressionManager.setValue(preset, 1);
  }, [expression]);

  const statusText = loadError || asset?.description || (hasAssets ? "已选择 VRM 资源" : "当前还没有可用的 VRM 资源");

  return (
    <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
      <div>
        <h2 className="text-lg font-semibold">VRM 虚拟角色</h2>
        <p className="text-sm text-slate-400">当前状态：{expression}</p>
      </div>
      {asset?.file_path ? (
        <div ref={mountRef} className="h-[420px] w-full overflow-hidden rounded-xl bg-slate-950" />
      ) : (
        <div className="flex h-[420px] w-full items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950 px-6 text-center text-sm text-slate-400">
          {hasAssets ? "VRM 资源缺少可访问路径，请检查 file_path 配置" : "还没有配置 VRM 模型。需要先上传 .vrm 文件并创建对应资源记录。"}
        </div>
      )}
      <div className={`text-sm ${loadError ? "text-red-300" : "text-slate-400"}`}>{statusText}</div>
    </div>
  );
}
