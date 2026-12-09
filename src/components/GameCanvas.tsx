import React, { useEffect, useRef } from 'react';
import {
  ITEMS,
  STRUCTURES,
  getRegionBounds,
} from '../data/gameData';
import {
  FloatingText,
  GameState,
  InteractionTarget,
  Particle,
  RegionId,
  ResolvedGraphicsQuality,
  ResourceNode,
  StructureType,
  WeatherType,
  WorldAnimal,
  WorldEnemy,
} from '../types/game';
import {
  MAIN_STREAM_POINTS,
  canPlaceStructure,
  getEffectiveDarkness,
  getIslandCoastlinePoints,
  getRegionEllipse,
  isBeachAt,
  isWaterAt,
} from '../utils/gameSimulation';

interface GameCanvasProps {
  gameState: GameState;
  buildModeStructure: StructureType | null;
  buildPreviewPos: { x: number; y: number };
  onMoveBuildPreview: (pos: { x: number; y: number }) => void;
  nearestTarget: InteractionTarget | null;
  particles: Particle[];
  floatingTexts: FloatingText[];
  graphicsQuality?: ResolvedGraphicsQuality;
  onCanvasTapWorld?: (worldX: number, worldY: number) => void;
}

const MYSTERIOUS_FOOTPRINT_TRACKS: Record<RegionId, [number, number, number][]> = {
  main: [
    [910, 1210, 0.3],
    [940, 1235, 0.35],
    [975, 1265, 0.3],
    [1380, 650, -0.6],
    [1415, 625, -0.5],
    [1445, 595, -0.45],
    [2060, 980, 1.1],
    [2095, 1010, 1.05],
  ],
  mist_reef: [
    [760, 680, -0.2],
    [795, 665, -0.15],
    [830, 655, -0.1],
  ],
  shadow_hollow: [
    [820, 960, 0.1],
    [860, 945, 0.15],
    [905, 935, 0.1],
    [1360, 880, 0.05],
    [1405, 875, 0.0],
    [1455, 870, -0.05],
    [1640, 850, 0.4],
  ],
  ashpeak_isle: [
    [740, 940, -0.3],
    [780, 915, -0.28],
    [1160, 660, 0.25],
    [1205, 675, 0.2],
  ],
  sunken_vault: [
    [620, 640, 0.0],
    [665, 635, 0.05],
    [820, 610, -0.15],
    [865, 595, -0.1],
  ],
};

function getDprForQuality(q: ResolvedGraphicsQuality): number {
  const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  switch (q) {
    case 'low':
      return Math.min(nativeDpr, 1.0);
    case 'medium':
      return Math.min(nativeDpr, 1.35);
    case 'high':
      return Math.min(nativeDpr, 1.75);
    case 'ultra':
      return Math.min(nativeDpr, 2.0);
  }
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  gameState,
  buildModeStructure,
  buildPreviewPos,
  onMoveBuildPreview,
  nearestTarget,
  particles,
  floatingTexts,
  graphicsQuality = 'high',
  onCanvasTapWorld,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef({ x: gameState.player.x, y: gameState.player.y });
  const prevRegionRef = useRef(gameState.activeRegion || 'main');
  const latestRef = useRef({
    gameState,
    buildModeStructure,
    buildPreviewPos,
    nearestTarget,
    particles,
    floatingTexts,
    graphicsQuality,
  });

  latestRef.current = {
    gameState,
    buildModeStructure,
    buildPreviewPos,
    nearestTarget,
    particles,
    floatingTexts,
    graphicsQuality,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const startTime = performance.now();

    const resize = (dpr: number) => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const targetW = Math.max(1, Math.floor(w * dpr));
      const targetH = Math.max(1, Math.floor(h * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    const render = (now: number) => {
      const {
        gameState: gs,
        buildModeStructure: bStruct,
        buildPreviewPos: bPos,
        nearestTarget: target,
        particles: parts,
        floatingTexts: floats,
        graphicsQuality: quality,
      } = latestRef.current;

      const dpr = getDprForQuality(quality);
      resize(dpr);
      const t = (now - startTime) / 1000;

      const region: RegionId = gs.activeRegion || 'main';
      if (prevRegionRef.current !== region) {
        cameraRef.current.x = gs.player.x;
        cameraRef.current.y = gs.player.y;
        prevRegionRef.current = region;
      }

      const bounds = getRegionBounds(region);
      const viewW = canvas.width / dpr;
      const viewH = canvas.height / dpr;
      const scale = Math.max(0.82, Math.min(1.35, viewH / 680));

      // Smooth camera follow
      cameraRef.current.x += (gs.player.x - cameraRef.current.x) * 0.14;
      cameraRef.current.y += (gs.player.y - cameraRef.current.y) * 0.14;
      const camX = cameraRef.current.x;
      const camY = cameraRef.current.y;

      // Frustum culling bounds in world coordinates
      const halfVisW = viewW / (2 * scale);
      const halfVisH = viewH / (2 * scale);
      const isInView = (wx: number, wy: number, pad = 160) =>
        wx >= camX - halfVisW - pad &&
        wx <= camX + halfVisW + pad &&
        wy >= camY - halfVisH - pad &&
        wy <= camY + halfVisH + pad;

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Background (Ocean or Subterranean Void)
      if (region === 'sunken_vault') {
        ctx.fillStyle = '#090A10';
      } else if (region === 'shadow_hollow') {
        ctx.fillStyle = '#092B34';
      } else if (region === 'ashpeak_isle') {
        ctx.fillStyle = '#18212A';
      } else if (region === 'mist_reef') {
        ctx.fillStyle = '#0A5E9E';
      } else {
        ctx.fillStyle = '#0D6FB8';
      }
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      ctx.translate(viewW / 2, viewH / 2);
      ctx.scale(scale, scale);
      ctx.translate(-camX, -camY);

      // Ocean wave glints (culled, omitted in underground vault)
      if (region !== 'sunken_vault' && quality !== 'low') {
        ctx.strokeStyle =
          region === 'shadow_hollow'
            ? 'rgba(128, 203, 196, 0.16)'
            : region === 'ashpeak_isle'
            ? 'rgba(255, 138, 101, 0.16)'
            : 'rgba(130, 224, 255, 0.25)';
        ctx.lineWidth = 3;
        const stepX = quality === 'medium' ? 290 : 230;
        const stepY = quality === 'medium' ? 170 : 130;
        for (let wy = 80; wy < bounds.height; wy += stepY) {
          for (let wx = 80; wx < bounds.width; wx += stepX) {
            if (!isInView(wx, wy, 90)) continue;
            const offset = Math.sin(t * 1.4 + wy * 0.02 + wx * 0.01) * 14;
            ctx.beginPath();
            ctx.moveTo(wx + offset, wy);
            ctx.quadraticCurveTo(wx + 24 + offset, wy - 7, wx + 48 + offset, wy);
            ctx.stroke();
          }
        }
      }

      // 2. Organic Island Coastline / Subterranean Cavern Perimeter
      const { cx, cy } = getRegionEllipse(region);
      const coastSteps = quality === 'low' ? 64 : 110;

      if (region === 'sunken_vault') {
        // Outer cavern rock walls
        ctx.fillStyle = '#1B1E28';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 44));
        ctx.fill();

        ctx.fillStyle = '#2B3040';
        ctx.strokeStyle = '#11141C';
        ctx.lineWidth = 6;
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 10));
        ctx.fill();
        ctx.stroke();

        // Main cavern stone floor
        ctx.fillStyle = '#363C4E';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 0));
        ctx.fill();
      } else {
        // Shallow reef / marshy bank
        ctx.fillStyle =
          region === 'mist_reef'
            ? '#2DD4DF'
            : region === 'shadow_hollow'
            ? '#1E5252'
            : region === 'ashpeak_isle'
            ? '#37474F'
            : '#2BB5E8';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 60 + Math.sin(t * 1.8) * 4));
        ctx.fill();

        // Surf foam / rocky froth
        ctx.fillStyle =
          region === 'shadow_hollow'
            ? 'rgba(178, 223, 219, 0.35)'
            : region === 'ashpeak_isle'
            ? 'rgba(207, 216, 220, 0.42)'
            : 'rgba(255, 255, 255, 0.72)';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 13 + Math.sin(t * 2.2) * 3.5));
        ctx.fill();

        // Shoreline sand / peat / black basalt sand
        ctx.fillStyle =
          region === 'mist_reef'
            ? '#F5DC93'
            : region === 'shadow_hollow'
            ? '#8E7D60'
            : region === 'ashpeak_isle'
            ? '#524C48'
            : '#F2CF7E';
        traceClosedCoastline(ctx, getIslandCoastlinePoints(region, coastSteps, 0));
        ctx.fill();

        // Interior terrain
        const innerPts = getIslandCoastlinePoints(region, coastSteps, 0).map((p) => ({
          x: cx + (p.x - cx) * 0.85,
          y: cy + (p.y - cy) * 0.85,
        }));
        ctx.fillStyle =
          region === 'mist_reef'
            ? '#4DA866'
            : region === 'shadow_hollow'
            ? '#3D5C3A'
            : region === 'ashpeak_isle'
            ? '#484340'
            : '#6DB33F';
        traceClosedCoastline(ctx, innerPts);
        ctx.fill();
      }

      // Region-specific terrain features
      drawRegionTerrainDetails(ctx, region, gs, t, quality, isInView);

      // Mysterious footprints across trails & camps (medium+)
      if (quality !== 'low') {
        const tracks = MYSTERIOUS_FOOTPRINT_TRACKS[region] || [];
        ctx.save();
        ctx.fillStyle = region === 'ashpeak_isle' ? 'rgba(20, 16, 16, 0.42)' : 'rgba(48, 30, 14, 0.34)';
        for (const [fx, fy, rot] of tracks) {
          if (!isInView(fx, fy, 60)) continue;
          ctx.save();
          ctx.translate(fx, fy);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.ellipse(-4, -3, 4.5, 2.3, 0, 0, Math.PI * 2);
          ctx.ellipse(4, 3, 4.5, 2.3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // 3. Draw Structures, Resource Nodes & Entities sorted by Y for 2.5D depth (viewport-culled)
      type Drawable = { y: number; draw: () => void };
      const drawables: Drawable[] = [];

      for (const node of gs.nodes) {
        if ((node.region || 'main') !== region) continue;
        if (node.hp <= 0) continue;
        if (!isInView(node.x, node.y, 150)) continue;
        const groundPlane =
          node.type === 'fresh_pond' ||
          node.type === 'shore_dock' ||
          node.type === 'tide_pool' ||
          node.type === 'swamp_pool' ||
          node.type === 'lava_vent';
        drawables.push({
          y: groundPlane ? node.y - 80 : node.y,
          draw: () => drawNode(ctx, node, t, gs.boatBuilt, target?.kind === 'node' && target.id === node.id),
        });
      }

      if (region === 'main') {
        for (const st of gs.structures) {
          if (!isInView(st.x, st.y, 150)) continue;
          drawables.push({
            y: st.type === 'farm' ? st.y - 40 : st.y,
            draw: () => drawStructure(ctx, st.type, st.x, st.y, t, target?.kind === 'structure' && target.id === st.id),
          });
        }
      }

      for (const animal of gs.animals) {
        if ((animal.region || 'main') !== region) continue;
        if (!isInView(animal.x, animal.y, 90)) continue;
        drawables.push({
          y: animal.y,
          draw: () => drawAnimal(ctx, animal, t, target?.kind === 'animal' && target.id === animal.id),
        });
      }

      const weather: WeatherType = gs.weather || 'clear';
      const darkInfo = getEffectiveDarkness(gs.timeOfDay, region, weather);
      const isNight = darkInfo.isNight;

      for (const enemy of gs.enemies) {
        if ((enemy.region || 'main') !== region) continue;
        if (enemy.hp <= 0 || enemy.respawnTimer > 0) continue;
        if (enemy.nightOnly && !isNight) continue;
        if (!isInView(enemy.x, enemy.y, 110)) continue;
        drawables.push({
          y: enemy.y,
          draw: () => drawEnemy(ctx, enemy, t, isNight),
        });
      }

      drawables.push({
        y: gs.player.y,
        draw: () => drawPlayer(ctx, gs),
      });

      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) {
        d.draw();
      }

      // 4. Watchtower Scout Perimeter Compasses
      if ((gs.scoutTimer || 0) > 0) {
        drawScoutCompassIndicators(ctx, gs, region, t);
      }

      // 5. Build Mode Placement Footprint Preview
      if (bStruct) {
        const def = STRUCTURES[bStruct];
        const check = canPlaceStructure(bStruct, bPos.x, bPos.y, gs);
        ctx.save();
        ctx.translate(bPos.x, bPos.y);
        ctx.fillStyle = check.valid ? 'rgba(46, 125, 50, 0.35)' : 'rgba(186, 26, 26, 0.42)';
        ctx.strokeStyle = check.valid ? '#88D982' : '#FFB4AB';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.roundRect(-def.width / 2, -def.height / 2, def.width, def.height, 10);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px Capriola, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(def.name, 0, -def.height / 2 - 10);
        ctx.restore();
      }

      // 6. Distant Eerie Fog Silhouettes (Night / Shadow Hollow / Sunken Vault on medium+)
      if (quality !== 'low' && (isNight || region === 'shadow_hollow' || region === 'sunken_vault')) {
        drawDistantSilhouettes(ctx, gs.player.x, gs.player.y, t, region);
      }

      // 7. World Particles (culled)
      for (const p of parts) {
        if (!isInView(p.x, p.y, 40)) continue;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. Floating Feedback Texts
      for (const ft of floats) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
        ctx.font = 'bold 16px "Sometype Mono", monospace';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#241910';
        ctx.lineWidth = 4;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 9. Atmospheric Night / Subterranean Darkness & Dynamic Lights
      if (darkInfo.darknessAlpha > 0.02) {
        const lw = Math.max(1, Math.floor(viewW));
        const lh = Math.max(1, Math.floor(viewH));
        if (!lightCanvasRef.current) {
          lightCanvasRef.current = document.createElement('canvas');
        }
        const lightCanvas = lightCanvasRef.current;
        if (lightCanvas.width !== lw || lightCanvas.height !== lh) {
          lightCanvas.width = lw;
          lightCanvas.height = lh;
        }
        const lctx = lightCanvas.getContext('2d');
        if (lctx) {
          lctx.globalCompositeOperation = 'source-over';
          lctx.clearRect(0, 0, lw, lh);
          lctx.fillStyle =
            region === 'sunken_vault'
              ? `rgba(6, 7, 16, ${darkInfo.darknessAlpha})`
              : region === 'shadow_hollow'
              ? `rgba(7, 16, 18, ${darkInfo.darknessAlpha})`
              : `rgba(6, 14, 30, ${darkInfo.darknessAlpha})`;
          lctx.fillRect(0, 0, lw, lh);

          lctx.globalCompositeOperation = 'destination-out';
          const punchLight = (wx: number, wy: number, radiusWorld: number) => {
            if (!isInView(wx, wy, radiusWorld + 40)) return;
            const sx = (wx - camX) * scale + viewW / 2;
            const sy = (wy - camY) * scale + viewH / 2;
            const r = radiusWorld * scale;
            const grad = lctx.createRadialGradient(sx, sy, r * 0.14, sx, sy, r);
            grad.addColorStop(0, 'rgba(0,0,0,1)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            lctx.fillStyle = grad;
            lctx.beginPath();
            lctx.arc(sx, sy, r, 0, Math.PI * 2);
            lctx.fill();
          };

          const toolLight = ITEMS[gs.player.equippedTool]?.toolPower?.lightRadius;
          const playerLight = toolLight ? toolLight + Math.sin(t * 9) * 5 : 138;
          punchLight(gs.player.x, gs.player.y, playerLight);

          if (region === 'main') {
            for (const st of gs.structures) {
              if (st.type === 'campfire') punchLight(st.x, st.y, 205 + Math.sin(t * 7) * 8);
              if (st.type === 'watchtower' || st.type === 'house') punchLight(st.x, st.y, 215);
            }
          }

          for (const node of gs.nodes) {
            if ((node.region || 'main') !== region || node.hp <= 0) continue;
            if (node.type === 'mist_obelisk') punchLight(node.x, node.y, 175);
            else if (node.type === 'lantern_shrine') punchLight(node.x, node.y, 215 + Math.sin(t * 6) * 6);
            else if (node.type === 'lava_vent') punchLight(node.x, node.y, 165 + Math.sin(t * 5) * 9);
            else if (node.type === 'cavern_exit') punchLight(node.x, node.y, 195);
            else if (node.type === 'obsidian_vein' && region === 'sunken_vault') punchLight(node.x, node.y, 95);
          }

          // Patrolling Bandits carry flickering torches at night / underground
          for (const enemy of gs.enemies) {
            if ((enemy.region || 'main') !== region || enemy.hp <= 0 || enemy.respawnTimer > 0) continue;
            if (enemy.species === 'bandit' || enemy.species === 'bandit_scout' || enemy.species === 'bandit_brute') {
              punchLight(enemy.x, enemy.y, 125 + Math.sin(t * 8 + enemy.x) * 4);
            }
          }

          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.drawImage(lightCanvas, 0, 0);
          ctx.restore();
        }
      }

      ctx.restore(); // end world transform

      // 10. Screen-Space Weather & Horror Vignette (Mist banks, Storm Rain/Lightning, Ashfall, Tension)
      drawScreenSpaceWeatherAndVignette(
        ctx,
        viewW,
        viewH,
        t,
        region,
        weather,
        quality,
        gs.tensionLevel || 0,
        gs.meters.health
      );

      ctx.restore(); // end dpr scale

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const viewW = rect.width;
    const viewH = rect.height;
    const scale = Math.max(0.82, Math.min(1.35, viewH / 680));
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const worldX = (sx - viewW / 2) / scale + cameraRef.current.x;
    const worldY = (sy - viewH / 2) / scale + cameraRef.current.y;

    const bounds = getRegionBounds(gameState.activeRegion || 'main');
    if (buildModeStructure) {
      onMoveBuildPreview({
        x: Math.max(120, Math.min(bounds.width - 120, worldX)),
        y: Math.max(120, Math.min(bounds.height - 120, worldY)),
      });
    } else if (onCanvasTapWorld) {
      onCanvasTapWorld(worldX, worldY);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      className="absolute inset-0 w-full h-full block cursor-crosshair"
    />
  );
};

function drawRegionTerrainDetails(
  ctx: CanvasRenderingContext2D,
  region: RegionId,
  gs: GameState,
  t: number,
  quality: ResolvedGraphicsQuality,
  isInView: (x: number, y: number, pad?: number) => boolean
) {
  if (region === 'main') {
    ctx.fillStyle = '#5CA232';
    ctx.beginPath();
    ctx.ellipse(930, 970, 390, 290, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(2050, 920, 340, 270, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Northern Stone Ruins highland plateau
    ctx.fillStyle = '#687366';
    ctx.beginPath();
    ctx.ellipse(1555, 580, 275, 145, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8F9B8C';
    ctx.beginPath();
    ctx.ellipse(1550, 560, 265, 132, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A7B2A3';
    ctx.fillRect(1425, 495, 250, 125);
    ctx.strokeStyle = '#687366';
    ctx.lineWidth = 3;
    ctx.strokeRect(1425, 495, 250, 125);
    ctx.fillStyle = '#7C8779';
    [
      [1435, 505],
      [1650, 505],
      [1435, 600],
      [1650, 600],
    ].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Dirt footpaths
    ctx.strokeStyle = '#C9A46B';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(1520, 1690);
    ctx.quadraticCurveTo(1485, 1420, 1500, 1190);
    ctx.quadraticCurveTo(1635, 1155, 1735, 1115);
    ctx.moveTo(1500, 1190);
    ctx.quadraticCurveTo(1470, 900, 1545, 615);
    ctx.moveTo(1490, 1190);
    ctx.quadraticCurveTo(1230, 1150, 960, 1130);
    ctx.stroke();

    // Winding Freshwater Stream
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#798A76';
    ctx.lineWidth = 34;
    tracePolyline(ctx, MAIN_STREAM_POINTS);
    ctx.stroke();

    ctx.strokeStyle = '#1E88E5';
    ctx.lineWidth = 22;
    tracePolyline(ctx, MAIN_STREAM_POINTS);
    ctx.stroke();

    if (quality !== 'low') {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 16]);
      ctx.lineDashOffset = -t * 32;
      tracePolyline(ctx, MAIN_STREAM_POINTS);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    // Grass tufts & wildflowers (culled)
    const step = quality === 'low' ? 210 : 135;
    for (let gx = 520; gx < 2480; gx += step) {
      for (let gy = 480; gy < 1680; gy += 120) {
        if (!isInView(gx, gy, 30)) continue;
        if (isWaterAt(gx, gy, 'main') || isBeachAt(gx, gy, 'main')) continue;
        if ((gx + gy) % 3 === 0) {
          ctx.fillStyle = '#4B8B26';
          ctx.beginPath();
          ctx.arc(gx, gy, 3.5, 0, Math.PI * 2);
          ctx.arc(gx + 8, gy + 3, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else if ((gx * 3 + gy) % 7 === 0) {
          ctx.fillStyle = '#FFF59D';
          ctx.beginPath();
          ctx.arc(gx + 4, gy - 4, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawBaseFarmRows(ctx, gs);
  } else if (region === 'mist_reef') {
    ctx.fillStyle = '#388E52';
    ctx.beginPath();
    ctx.ellipse(980, 600, 260, 190, 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#78909C';
    ctx.beginPath();
    ctx.ellipse(1140, 470, 95, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#37474F';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = '#D9B679';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(430, 710);
    ctx.quadraticCurveTo(690, 680, 940, 635);
    ctx.quadraticCurveTo(1060, 560, 1135, 480);
    ctx.stroke();
  } else if (region === 'shadow_hollow') {
    // Gloomy dark forest clearings
    ctx.fillStyle = '#2A422B';
    ctx.beginPath();
    ctx.ellipse(1000, 880, 370, 260, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1660, 890, 320, 230, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Muddy abandoned village road
    ctx.strokeStyle = '#5D4E3B';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(470, 1080);
    ctx.quadraticCurveTo(780, 980, 1150, 910);
    ctx.quadraticCurveTo(1480, 860, 1740, 880);
    ctx.stroke();

    // Abandoned Wooden Settlement Ruin Foundations
    ctx.fillStyle = '#5D4037';
    ctx.strokeStyle = '#2B1B17';
    ctx.lineWidth = 3;
    [
      [1480, 790, 96, 62],
      [1640, 960, 106, 68],
      [1390, 960, 84, 58],
    ].forEach(([rx, ry, rw, rh]) => {
      if (!isInView(rx, ry, 140)) return;
      ctx.fillRect(rx - rw / 2, ry - rh / 2, rw, rh);
      ctx.strokeRect(rx - rw / 2, ry - rh / 2, rw, rh);
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, ry);
      ctx.lineTo(rx + rw / 2, ry);
      ctx.stroke();
    });
  } else if (region === 'ashpeak_isle') {
    // Scorched Obsidian Plateau & Caldera Floor
    ctx.fillStyle = '#332F2D';
    ctx.beginPath();
    ctx.ellipse(1340, 790, 440, 310, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Glowing magma fissure cracks in the eastern caldera
    ctx.save();
    ctx.strokeStyle = `rgba(255, 87, 34, ${0.65 + Math.sin(t * 4) * 0.2})`;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1400, 720);
    ctx.lineTo(1520, 780);
    ctx.lineTo(1660, 740);
    ctx.moveTo(1520, 780);
    ctx.lineTo(1580, 920);
    ctx.stroke();
    ctx.restore();

    // Cinder trail
    ctx.strokeStyle = '#6E5A4F';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(460, 990);
    ctx.quadraticCurveTo(840, 880, 1150, 790);
    ctx.quadraticCurveTo(1420, 780, 1620, 820);
    ctx.stroke();
  } else if (region === 'sunken_vault') {
    // Chiseled Ancient Crypt Mosaic Plaza
    ctx.fillStyle = '#2A3042';
    ctx.fillRect(1020, 460, 420, 380);
    ctx.strokeStyle = '#181C28';
    ctx.lineWidth = 4;
    ctx.strokeRect(1020, 460, 420, 380);

    // Ancient stone pathway
    ctx.strokeStyle = '#4B536E';
    ctx.lineWidth = 38;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(410, 650);
    ctx.lineTo(1180, 650);
    ctx.stroke();

    // Faint glowing crystal floor rune circle
    ctx.strokeStyle = `rgba(77, 208, 225, ${0.35 + Math.sin(t * 3) * 0.15})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1240, 650, 72, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDistantSilhouettes(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  t: number,
  region: RegionId
) {
  ctx.save();
  const baseOpacity = region === 'sunken_vault' ? 0.42 : 0.32;
  ctx.fillStyle = `rgba(4, 7, 14, ${baseOpacity})`;
  for (let i = 0; i < 3; i++) {
    const ang = t * 0.08 + i * 2.15;
    const dist = 250 + Math.sin(t * 0.6 + i) * 35;
    const sx = px + Math.cos(ang) * dist;
    const sy = py + Math.sin(ang) * dist;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 14, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 9, 0, Math.PI * 2);
    ctx.fill();
    // Eerie faint pinpoint eyes
    ctx.fillStyle = 'rgba(255, 82, 82, 0.45)';
    ctx.beginPath();
    ctx.arc(sx - 3, sy - 22, 1.5, 0, Math.PI * 2);
    ctx.arc(sx + 3, sy - 22, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(4, 7, 14, ${baseOpacity})`;
  }
  ctx.restore();
}

function drawScreenSpaceWeatherAndVignette(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  t: number,
  region: RegionId,
  weather: WeatherType,
  quality: ResolvedGraphicsQuality,
  tensionLevel: number,
  health: number
) {
  // Drifting mist / fog layers
  const showMist = weather === 'mist' || region === 'mist_reef' || region === 'shadow_hollow';
  if (showMist) {
    const bankCount = quality === 'low' ? 2 : quality === 'medium' ? 4 : 6;
    ctx.save();
    for (let i = 0; i < bankCount; i++) {
      const fx = ((t * (18 + i * 5) + i * 270) % (viewW + 460)) - 230;
      const fy = (viewH / (bankCount + 1)) * (i + 1) + Math.sin(t * 0.4 + i) * 28;
      const rad = 180 + (i % 3) * 45;
      const grad = ctx.createRadialGradient(fx, fy, rad * 0.15, fx, fy, rad);
      const mistColor =
        region === 'shadow_hollow'
          ? 'rgba(180, 215, 200, 0.16)'
          : 'rgba(220, 242, 248, 0.15)';
      grad.addColorStop(0, mistColor);
      grad.addColorStop(1, 'rgba(220, 242, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(fx, fy, rad * 1.45, rad * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Storm rain & occasional lightning flash (outdoors only)
  if (weather === 'storm' && region !== 'sunken_vault') {
    const dropCount = quality === 'low' ? 28 : quality === 'medium' ? 52 : 85;
    ctx.save();
    ctx.strokeStyle = 'rgba(195, 228, 255, 0.36)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < dropCount; i++) {
      const rx = ((i * 97 + t * 290) % (viewW + 80)) - 40;
      const ry = ((i * 53 + t * 620) % (viewH + 60)) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 10, ry + 20);
    }
    ctx.stroke();

    // Subtle lightning flash pulse
    const flashWave = Math.sin(t * 2.1) * Math.sin(t * 7.3);
    if (flashWave > 0.965) {
      ctx.fillStyle = `rgba(225, 245, 255, ${(flashWave - 0.965) * 9})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    ctx.restore();
  }

  // Ashpeak / Ashfall embers & ash flakes
  if (weather === 'ashfall' || region === 'ashpeak_isle') {
    const flakeCount = quality === 'low' ? 18 : quality === 'medium' ? 35 : 55;
    ctx.save();
    for (let i = 0; i < flakeCount; i++) {
      const ax = ((i * 113 + t * (28 + (i % 4) * 8)) % (viewW + 40)) - 20;
      const ay = ((i * 67 + t * (45 + (i % 3) * 14)) % (viewH + 40)) - 20;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(255, 112, 67, 0.75)' : 'rgba(215, 210, 205, 0.45)';
      ctx.beginPath();
      ctx.arc(ax, ay, i % 5 === 0 ? 2.4 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Danger / Pursuit / Low-Health Horror Vignette
  const lowHpFactor = health < 40 ? (40 - health) / 40 : 0;
  const horrorIntensity = Math.min(0.85, Math.max(tensionLevel * 0.65, lowHpFactor * 0.75));
  if (horrorIntensity > 0.08) {
    const pulse = 1 + Math.sin(t * 6) * 0.12;
    const outerR = Math.max(viewW, viewH) * 0.72;
    const grad = ctx.createRadialGradient(viewW / 2, viewH / 2, outerR * 0.35, viewW / 2, viewH / 2, outerR);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(115, 10, 16, ${Math.min(0.62, horrorIntensity * 0.55 * pulse)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

function traceClosedCoastline(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[]) {
  if (pts.length < 3) return;
  ctx.beginPath();
  const firstMidX = (pts[pts.length - 1].x + pts[0].x) / 2;
  const firstMidY = (pts[pts.length - 1].y + pts[0].y) / 2;
  ctx.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
  }
  ctx.closePath();
}

function tracePolyline(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
}

function drawScoutCompassIndicators(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  region: RegionId,
  t: number
) {
  const px = gs.player.x;
  const py = gs.player.y;
  const undiscoveredClueIds = new Set(gs.clues.filter((c) => !c.discovered).map((c) => c.id));
  const undiscoveredBookIds = new Set(gs.books.filter((b) => !b.discovered).map((b) => b.id));

  const pointsOfInterest: { x: number; y: number; color: string }[] = [];
  for (const node of gs.nodes) {
    if ((node.region || 'main') !== region || node.hp <= 0) continue;
    if (
      (node.clueId && undiscoveredClueIds.has(node.clueId)) ||
      (node.bookId && undiscoveredBookIds.has(node.bookId)) ||
      node.type === 'ancient_chest'
    ) {
      pointsOfInterest.push({ x: node.x, y: node.y, color: '#F5B82E' });
    }
  }
  for (const enemy of gs.enemies) {
    if ((enemy.region || 'main') !== region || enemy.hp <= 0 || enemy.respawnTimer > 0) continue;
    const d = Math.hypot(enemy.x - px, enemy.y - py);
    if (d < 560) {
      pointsOfInterest.push({ x: enemy.x, y: enemy.y, color: '#FF5252' });
    }
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(245, 184, 46, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 74 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
  ctx.stroke();

  for (const poi of pointsOfInterest) {
    const dx = poi.x - px;
    const dy = poi.y - py;
    const dist = Math.hypot(dx, dy);
    if (dist < 65) continue;
    const ang = Math.atan2(dy, dx);
    const ix = px + Math.cos(ang) * 76;
    const iy = py + Math.sin(ang) * 76;
    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(ang);
    ctx.fillStyle = poi.color;
    ctx.strokeStyle = '#241910';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawBaseFarmRows(ctx: CanvasRenderingContext2D, gs: GameState) {
  const startX = 1550;
  const startY = 1250;
  ctx.save();
  ctx.fillStyle = '#754927';
  ctx.strokeStyle = '#4C2700';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(startX - 58, startY - 42, 116, 84, 8);
  ctx.fill();
  ctx.stroke();

  gs.plots.slice(0, 4).forEach((plot, idx) => {
    const px = startX - 32 + (idx % 2) * 64;
    const py = startY - 18 + Math.floor(idx / 2) * 36;
    ctx.fillStyle = plot.state === 'needs_water' ? '#9C683D' : '#5D361B';
    ctx.fillRect(px - 22, py - 10, 44, 20);
    if (plot.cropId) {
      const stage = plot.state === 'ready' ? 1 : 0.65;
      ctx.fillStyle = plot.cropId === 'berries' ? '#E53935' : plot.cropId === 'carrots' ? '#FB8C00' : '#F5B82E';
      ctx.beginPath();
      ctx.arc(px - 10, py, 4.5 * stage, 0, Math.PI * 2);
      ctx.arc(px + 10, py, 4.5 * stage, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#43A047';
      ctx.beginPath();
      ctx.arc(px - 10, py - 5, 5 * stage, 0, Math.PI * 2);
      ctx.arc(px + 10, py - 5, 5 * stage, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

function drawNode(
  ctx: CanvasRenderingContext2D,
  node: ResourceNode,
  t: number,
  boatBuilt: boolean,
  isTarget: boolean
) {
  ctx.save();
  const shakeX = node.hitShake > 0 ? Math.sin(t * 55) * 4 * node.hitShake : 0;
  ctx.translate(node.x + shakeX, node.y);

  if (isTarget) {
    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 6, node.radius + 10, (node.radius + 10) * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (node.type === 'fresh_pond') {
    ctx.fillStyle = '#788875';
    ctx.beginPath();
    ctx.ellipse(0, 0, 74, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E88E5';
    ctx.beginPath();
    ctx.ellipse(0, 0, 64, 43, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-10, -4, 24 + Math.sin(t * 2) * 3, 12 + Math.sin(t * 2) * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (node.type === 'swamp_pool') {
    ctx.fillStyle = '#33422E';
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4B633F';
    ctx.beginPath();
    ctx.ellipse(0, 0, 39, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(174, 213, 129, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-8, -3, 7 + Math.sin(t * 2.5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (node.type === 'lava_vent') {
    ctx.fillStyle = '#2A2322';
    ctx.strokeStyle = '#140F0E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const pulse = 1 + Math.sin(t * 5) * 0.1;
    ctx.fillStyle = '#FF5722';
    ctx.beginPath();
    ctx.ellipse(0, 0, 21 * pulse, 13 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFC107';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 * pulse, 6 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (node.type === 'tide_pool') {
    ctx.fillStyle = '#9E9E9E';
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#26C6DA';
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF8A65';
    ctx.beginPath();
    ctx.arc(-8, 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(4, -2, 11 + Math.sin(t * 2.4) * 2, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (node.type === 'shore_dock') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-34, -22, 68, 96);
    ctx.fillStyle = '#9C5A25';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 3;
    for (let py = -22; py <= 58; py += 16) {
      ctx.fillRect(-34, py, 68, 13);
      ctx.strokeRect(-34, py, 68, 13);
    }
    if (boatBuilt) {
      ctx.save();
      ctx.translate(46, 36 + Math.sin(t * 2.5) * 3);
      ctx.fillStyle = '#A05A2C';
      ctx.strokeStyle = '#3E2009';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 14, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF8E1';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(16, -4);
      ctx.lineTo(0, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (node.type === 'cavern_entrance') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 32, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#454C59';
    ctx.strokeStyle = '#1B1E26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -4, 28, Math.PI, 0);
    ctx.lineTo(28, 14);
    ctx.lineTo(-28, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#090B12';
    ctx.beginPath();
    ctx.arc(0, 0, 18, Math.PI, 0);
    ctx.lineTo(18, 14);
    ctx.lineTo(-18, 14);
    ctx.closePath();
    ctx.fill();
    // Eerie cyan mist from below
    ctx.fillStyle = `rgba(77, 208, 225, ${0.22 + Math.sin(t * 3) * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(0, 8, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.type === 'cavern_exit') {
    ctx.fillStyle = 'rgba(255, 241, 168, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D7A36B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, -42);
    ctx.lineTo(-10, 12);
    ctx.moveTo(10, -42);
    ctx.lineTo(10, 12);
    for (let ry = -32; ry <= 4; ry += 11) {
      ctx.moveTo(-10, ry);
      ctx.lineTo(10, ry);
    }
    ctx.stroke();
  } else if (node.type === 'ancient_chest') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6D3B17';
    ctx.strokeStyle = '#241408';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-19, -15, 38, 26, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F5B82E';
    ctx.fillRect(-19, -5, 38, 4);
    ctx.fillRect(-4, -8, 8, 9);
  } else if (node.type === 'abandoned_camp') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Torn canvas lean-to tent
    ctx.fillStyle = '#8D7B68';
    ctx.strokeStyle = '#3E2E20';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-26, 8);
    ctx.lineTo(-4, -22);
    ctx.lineTo(24, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cold charred firepit
    ctx.fillStyle = '#37474F';
    ctx.beginPath();
    ctx.arc(12, 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (node.type === 'lantern_shrine') {
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78909C';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-11, -24, 22, 34);
    ctx.strokeRect(-11, -24, 22, 34);
    ctx.fillStyle = '#FFB300';
    ctx.beginPath();
    ctx.arc(0, -16, 7 + Math.sin(t * 7) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.type === 'obsidian_vein') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 27, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#251D33';
    ctx.strokeStyle = '#0D0814';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-22, 8);
    ctx.lineTo(-15, -16);
    ctx.lineTo(4, -22);
    ctx.lineTo(22, -6);
    ctx.lineTo(18, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7C4DFF';
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(-4, -18);
    ctx.lineTo(3, -3);
    ctx.moveTo(4, 2);
    ctx.lineTo(11, -15);
    ctx.lineTo(16, 3);
    ctx.fill();
  } else if (node.type === 'driftwood') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#BC8F5F';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-22, -6, 44, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-18, -14);
    ctx.lineTo(-12, -16);
    ctx.lineTo(-4, -6);
    ctx.fill();
    ctx.stroke();
  } else if (node.type === 'supply_crate') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A8642D';
    ctx.strokeStyle = '#3E2009';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-17, -14, 34, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#546E7A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-17, -3);
    ctx.lineTo(17, -3);
    ctx.stroke();
    ctx.fillStyle = '#F5B82E';
    ctx.fillRect(-3, -6, 6, 7);
  } else if (node.type === 'oak_tree') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 30, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#79451E';
    ctx.strokeStyle = '#3B1E08';
    ctx.lineWidth = 3;
    ctx.fillRect(-9, -16, 18, 28);
    ctx.strokeRect(-9, -16, 18, 28);
    const sway = Math.sin(t * 1.6 + node.x * 0.01) * 1.5;
    ctx.fillStyle = node.region === 'shadow_hollow' ? '#235927' : '#2E7D32';
    ctx.beginPath();
    ctx.arc(sway - 12, -26, 22, 0, Math.PI * 2);
    ctx.arc(sway + 12, -26, 22, 0, Math.PI * 2);
    ctx.arc(sway, -40, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = node.region === 'shadow_hollow' ? '#337538' : '#43A047';
    ctx.beginPath();
    ctx.arc(sway - 4, -42, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.type === 'pine_tree') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6D3B17';
    ctx.strokeStyle = '#3B1E08';
    ctx.lineWidth = 3;
    ctx.fillRect(-7, -10, 14, 22);
    ctx.strokeRect(-7, -10, 14, 22);
    const sway = Math.sin(t * 1.8 + node.y * 0.01) * 1.5;
    for (let layer = 0; layer < 3; layer++) {
      const yOff = -8 - layer * 16;
      const w = 30 - layer * 6;
      ctx.fillStyle =
        node.region === 'shadow_hollow'
          ? layer === 2
            ? '#33693A'
            : '#1B4423'
          : layer === 2
          ? '#43A047'
          : '#1B6D24';
      ctx.beginPath();
      ctx.moveTo(sway, yOff - 24);
      ctx.lineTo(w, yOff);
      ctx.lineTo(-w, yOff);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (node.type === 'stone_rock' || node.type === 'metal_vein') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = node.type === 'metal_vein' ? '#546E7A' : '#8C939A';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-22, 8);
    ctx.lineTo(-16, -14);
    ctx.lineTo(4, -20);
    ctx.lineTo(22, -6);
    ctx.lineTo(18, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (node.type === 'metal_vein') {
      ctx.fillStyle = '#90CAF9';
      ctx.fillRect(-8, -10, 8, 7);
      ctx.fillRect(4, -4, 7, 6);
    }
  } else if (node.type === 'reef_crystal') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#455A64';
    ctx.strokeStyle = '#1C313A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#26C6DA';
    ctx.strokeStyle = '#006064';
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.lineTo(-8, -20);
    ctx.lineTo(0, 2);
    ctx.moveTo(-2, 4);
    ctx.lineTo(6, -26);
    ctx.lineTo(14, 4);
    ctx.fill();
    ctx.stroke();
  } else if (node.type === 'berry_bush') {
    ctx.fillStyle = '#2E7D32';
    ctx.strokeStyle = '#143D17';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E53935';
    [[-6, -4], [5, -6], [2, 4], [-5, 5]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (node.type === 'herb_patch') {
    ctx.fillStyle = '#43A047';
    ctx.strokeStyle = '#1B4D1E';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 6, -2, 6, 10, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (node.type === 'ruin_relic') {
    const pulse = 1 + Math.sin(t * 4) * 0.14;
    ctx.fillStyle = 'rgba(245, 184, 46, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = node.bookId ? '#8D5122' : '#F5B82E';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-12, -10, 24, 20, 4);
    ctx.fill();
    ctx.stroke();
  } else if (node.type === 'mist_obelisk') {
    const pulse = 1 + Math.sin(t * 3.5) * 0.12;
    ctx.fillStyle = 'rgba(77, 208, 225, 0.28)';
    ctx.beginPath();
    ctx.arc(0, -16, 30 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#546E7A';
    ctx.strokeStyle = '#1C313A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, 12);
    ctx.lineTo(-11, -34);
    ctx.lineTo(0, -48);
    ctx.lineTo(11, -34);
    ctx.lineTo(16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4DD0E1';
    ctx.beginPath();
    ctx.arc(0, -24, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawStructure(
  ctx: CanvasRenderingContext2D,
  type: StructureType,
  x: number,
  y: number,
  t: number,
  isTarget: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  const def = STRUCTURES[type];

  if (isTarget) {
    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-def.width / 2 - 6, -def.height / 2 - 6, def.width + 12, def.height + 12, 12);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, def.height * 0.35, def.width * 0.45, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  if (type === 'campfire') {
    ctx.fillStyle = '#78909C';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 2.5;
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 14, Math.sin(ang) * 9 + 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const flicker = Math.sin(t * 14) * 3;
    ctx.fillStyle = '#FF6D00';
    ctx.beginPath();
    ctx.moveTo(0, -22 + flicker);
    ctx.quadraticCurveTo(14, -4, 0, 6);
    ctx.quadraticCurveTo(-14, -4, 0, -22 + flicker);
    ctx.fill();
    ctx.fillStyle = '#FFEB3B';
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'house') {
    ctx.fillStyle = '#E3B57E';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 3;
    ctx.fillRect(-52, -16, 104, 60);
    ctx.strokeRect(-52, -16, 104, 60);
    ctx.fillStyle = '#D84315';
    ctx.beginPath();
    ctx.moveTo(-62, -14);
    ctx.lineTo(0, -56);
    ctx.lineTo(62, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5D3A1A';
    ctx.fillRect(-14, 12, 28, 32);
    ctx.strokeRect(-14, 12, 28, 32);
  } else if (type === 'workshop') {
    ctx.fillStyle = '#90A4AE';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 3;
    ctx.fillRect(-46, -14, 92, 54);
    ctx.strokeRect(-46, -14, 92, 54);
    ctx.fillStyle = '#A05A2C';
    ctx.beginPath();
    ctx.moveTo(-54, -12);
    ctx.lineTo(0, -48);
    ctx.lineTo(54, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF6D00';
    ctx.beginPath();
    ctx.arc(0, 20, 14, Math.PI, 0);
    ctx.lineTo(14, 40);
    ctx.lineTo(-14, 40);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'storage') {
    ctx.fillStyle = '#BC7A3E';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 3;
    ctx.fillRect(-44, -22, 88, 58);
    ctx.strokeRect(-44, -22, 88, 58);
    ctx.fillStyle = '#D84315';
    ctx.fillRect(-48, -32, 96, 16);
    ctx.strokeRect(-48, -32, 96, 16);
  } else if (type === 'farm') {
    ctx.fillStyle = '#6D4C41';
    ctx.strokeStyle = '#3E2723';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-48, -34, 96, 68, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#43A047';
    for (let fx = -28; fx <= 28; fx += 28) {
      ctx.beginPath();
      ctx.arc(fx, -8, 7, 0, Math.PI * 2);
      ctx.arc(fx, 14, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'wall') {
    ctx.fillStyle = '#9C5A25';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 2.5;
    for (let wx = -42; wx <= 30; wx += 14) {
      ctx.beginPath();
      ctx.moveTo(wx, 18);
      ctx.lineTo(wx, -14);
      ctx.lineTo(wx + 6, -22);
      ctx.lineTo(wx + 12, -14);
      ctx.lineTo(wx + 12, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (type === 'watchtower') {
    ctx.fillStyle = '#8D5122';
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 3;
    ctx.fillRect(-26, -24, 52, 58);
    ctx.strokeRect(-26, -24, 52, 58);
    ctx.fillStyle = '#D84315';
    ctx.beginPath();
    ctx.moveTo(-34, -24);
    ctx.lineTo(0, -56);
    ctx.lineTo(34, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F5B82E';
    ctx.beginPath();
    ctx.arc(0, -14, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawAnimal(ctx: CanvasRenderingContext2D, animal: WorldAnimal, t: number, isTarget: boolean) {
  ctx.save();
  const bob = Math.abs(Math.sin(t * 5 + animal.x)) * 2;
  ctx.translate(animal.x, animal.y - bob);

  if (isTarget) {
    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 2, 22, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 10 + bob, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (animal.species === 'hen') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#3E2009';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E53935';
    ctx.beginPath();
    ctx.arc(7, -12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (animal.species === 'sheep') {
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#3E2009';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D7B290';
    ctx.beginPath();
    ctx.arc(12, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#CFD8DC';
    ctx.strokeStyle = '#37474F';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(4, -14, 3, 8);
    ctx.fillRect(8, -14, 3, 8);
  }

  if (animal.tamed) {
    ctx.fillStyle = '#E53935';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', 0, -18);
  }

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: WorldEnemy, t: number, isNight: boolean) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 13, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const flash = enemy.hitFlash > 0;
  const r = enemy.species === 'bear' || enemy.species === 'bandit_brute' ? 20 : 15;
  ctx.strokeStyle = '#1B1108';
  ctx.lineWidth = 2.4;

  if (enemy.species === 'wolf') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#78909C';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -7);
    ctx.lineTo(-11, -17);
    ctx.lineTo(-2, -10);
    ctx.moveTo(4, -7);
    ctx.lineTo(8, -17);
    ctx.lineTo(10, -7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#FFFFFF' : '#B0BEC5';
    ctx.beginPath();
    ctx.ellipse(10, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.species === 'bear') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#6D3B17';
    ctx.beginPath();
    ctx.arc(-12, -14, 6, 0, Math.PI * 2);
    ctx.arc(12, -14, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#FFFFFF' : '#BC8F5F';
    ctx.beginPath();
    ctx.ellipse(0, 5, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.species === 'goblin') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#43A047';
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(-21, -10);
    ctx.lineTo(-11, 2);
    ctx.moveTo(12, -4);
    ctx.lineTo(21, -10);
    ctx.lineTo(11, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8D5122';
    ctx.fillRect(-10, 4, 20, 9);
    ctx.strokeStyle = '#4C2700';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(11, 4);
    ctx.lineTo(19, -8);
    ctx.stroke();
  } else if (enemy.species === 'bandit' || enemy.species === 'bandit_scout' || enemy.species === 'bandit_brute') {
    const isBrute = enemy.species === 'bandit_brute';
    const isScout = enemy.species === 'bandit_scout';
    const cloakColor = flash ? '#FFFFFF' : isBrute ? '#4A1B1B' : isScout ? '#243B40' : '#4E2A1E';
    const trimColor = flash ? '#FFFFFF' : isBrute ? '#B71C1C' : isScout ? '#00838F' : '#C62828';

    // Body / Armored Mantle
    ctx.fillStyle = cloakColor;
    ctx.beginPath();
    ctx.roundRect(isBrute ? -15 : -11, -6, isBrute ? 30 : 22, 22, 6);
    ctx.fill();
    ctx.stroke();

    // Hood / Head
    ctx.fillStyle = flash ? '#FFFFFF' : '#3E2723';
    ctx.beginPath();
    ctx.arc(0, -13, isBrute ? 12 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crimson / Teal Bandana Mask
    ctx.fillStyle = trimColor;
    ctx.fillRect(-8, -13, 16, 6);
    ctx.strokeRect(-8, -13, 16, 6);

    // Weapon (Blade / Daggers / Heavy Axe)
    ctx.strokeStyle = '#B0BEC5';
    ctx.lineWidth = isBrute ? 4.5 : 3;
    ctx.beginPath();
    ctx.moveTo(11, 2);
    ctx.lineTo(isBrute ? 23 : 19, isBrute ? -15 : -11);
    ctx.stroke();

    // Leader war-crest
    if (enemy.isLeader) {
      ctx.fillStyle = '#F5B82E';
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(0, -31);
      ctx.lineTo(6, -24);
      ctx.closePath();
      ctx.fill();
    }

    // Bandit Torch Flare at night
    if (isNight) {
      ctx.fillStyle = '#FF8F00';
      ctx.beginPath();
      ctx.arc(-13, -4, 4 + Math.sin(t * 14) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Shadow Beast
    ctx.fillStyle = 'rgba(106, 27, 154, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 21 + Math.sin(t * 7) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#FFFFFF' : '#4A148C';
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(-16, -22);
    ctx.lineTo(-3, -14);
    ctx.lineTo(3, -14);
    ctx.lineTo(16, -22);
    ctx.lineTo(10, -10);
    ctx.arc(0, 0, 15, -0.5, Math.PI + 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Eyes
  const isChasing = enemy.aggro || enemy.aiState === 'chase';
  const isInvestigating = !isChasing && enemy.aiState === 'investigate';
  const eyeY = enemy.species.startsWith('bandit') ? -15 : -3;
  ctx.fillStyle = isChasing ? '#FF5252' : '#FFE082';
  ctx.beginPath();
  ctx.arc(-4, eyeY, 2.3, 0, Math.PI * 2);
  ctx.arc(4, eyeY, 2.3, 0, Math.PI * 2);
  ctx.fill();

  if (isChasing) {
    ctx.fillStyle = '#FF5252';
    ctx.font = 'bold 16px Boogaloo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -r - 12 + Math.sin(t * 10) * 2);
  } else if (isInvestigating) {
    ctx.fillStyle = '#FFD54F';
    ctx.font = 'bold 15px Boogaloo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, -r - 12 + Math.sin(t * 6) * 2);
  }

  if (enemy.hp < enemy.maxHp) {
    ctx.fillStyle = '#1B1108';
    ctx.fillRect(-18, -r - 10, 36, 5);
    ctx.fillStyle = '#E53935';
    ctx.fillRect(-17, -r - 9, 34 * (enemy.hp / enemy.maxHp), 3);
  }

  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, gs: GameState) {
  const { player } = gs;
  ctx.save();
  ctx.translate(player.x, player.y);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const walkBob = Math.abs(Math.sin(player.walkPhase)) * 3;
  ctx.translate(0, -walkBob);

  const legOffset = Math.sin(player.walkPhase) * 4;
  ctx.fillStyle = '#5D361B';
  ctx.strokeStyle = '#241910';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-8, 6 + legOffset * 0.4, 6, 10, 2);
  ctx.roundRect(2, 6 - legOffset * 0.4, 6, 10, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = player.hurtFlash > 0 ? '#FF8A80' : player.equippedArmor ? '#8D5122' : '#F2E4CE';
  ctx.beginPath();
  ctx.roundRect(-11, -10, 22, 19, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#A05A2C';
  ctx.beginPath();
  ctx.roundRect(-14, -9, 6, 14, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = player.hurtFlash > 0 ? '#FFAB91' : '#FAD0AC';
  ctx.beginPath();
  ctx.arc(0, -18, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#6E3512';
  ctx.beginPath();
  ctx.arc(0, -22, 12, Math.PI * 0.9, Math.PI * 2.1);
  ctx.lineTo(10, -18);
  ctx.lineTo(-10, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const ex = player.facingX * 3;
  const ey = player.facingY * 1.5;
  ctx.fillStyle = '#241910';
  ctx.beginPath();
  ctx.arc(-4 + ex, -17 + ey, 1.8, 0, Math.PI * 2);
  ctx.arc(4 + ex, -17 + ey, 1.8, 0, Math.PI * 2);
  ctx.fill();

  const toolDef = ITEMS[player.equippedTool];
  const angleBase = Math.atan2(player.facingY, player.facingX);
  const swingAngle = player.swingTimer > 0 ? Math.sin(player.swingTimer * Math.PI * 4) * 1.1 : 0;

  ctx.save();
  ctx.rotate(angleBase + swingAngle);
  ctx.strokeStyle = '#6D3B17';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, 4);
  ctx.lineTo(24, 4);
  ctx.stroke();

  if (player.equippedTool === 'torch' || player.equippedTool === 'lantern') {
    ctx.fillStyle = player.equippedTool === 'lantern' ? '#FFEE58' : '#FF9800';
    ctx.beginPath();
    ctx.arc(25, 4, player.equippedTool === 'lantern' ? 6 : 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (toolDef.id.includes('spear')) {
    ctx.fillStyle =
      toolDef.id === 'obsidian_spear'
        ? '#7C4DFF'
        : toolDef.id === 'iron_spear'
        ? '#B0BEC5'
        : '#EFEBE9';
    ctx.beginPath();
    ctx.moveTo(23, 0);
    ctx.lineTo(34, 4);
    ctx.lineTo(23, 8);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#B0BEC5';
    ctx.fillRect(20, -2, 7, 10);
  }

  if (player.swingTimer > 0) {
    ctx.strokeStyle = 'rgba(255, 248, 225, 0.78)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 32, -0.7, 0.7);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}
