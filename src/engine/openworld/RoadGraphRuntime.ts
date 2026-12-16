import * as THREE from 'three';
import {
  getRawTerrainHeight,
  RoadCategory,
  RegionId,
  WORLD_EDGES,
  WORLD_NODES,
  WorldEdge,
  WorldNode,
} from '../../data/worldMap';

export interface RoadSample {
  x: number;
  y: number;
  z: number;
  tx: number; // unit forward tangent X
  ty: number; // unit forward tangent Y
  tz: number; // unit forward tangent Z
  rx: number; // unit right normal X
  rz: number; // unit right normal Z
  width: number;
  edgeId: string;
  regionId: RegionId;
  category: RoadCategory;
  speedLimitKmh: number;
  t: number; // 0..1 along spline
}

export interface CompiledEdge {
  edge: WorldEdge;
  curve: THREE.CatmullRomCurve3;
  length: number;
  samples: RoadSample[];
}

export interface RoadSurfaceQuery {
  onRoad: boolean;
  onNodeDeck: boolean;
  distanceToEdge: number;
  surfaceY: number;
  slopePitch: number;
  speedLimitKmh: number;
  roadName: string;
  regionId: RegionId;
}

export interface RouteResult {
  nodeIds: string[];
  points: { x: number; z: number }[];
  totalDistanceMeters: number;
}

const GRID_CELL = 80;

class RoadGraphRuntime {
  public readonly nodesById: Map<string, WorldNode> = new Map();
  public readonly compiledEdges: CompiledEdge[] = [];
  public readonly edgesById: Map<string, CompiledEdge> = new Map();
  public readonly adjacency: Map<string, { to: string; edgeId: string; length: number }[]> =
    new Map();

  private sampleGrid: Map<string, RoadSample[]> = new Map();

  constructor() {
    for (const node of WORLD_NODES) {
      this.nodesById.set(node.id, node);
      this.adjacency.set(node.id, []);
    }

    for (const edge of WORLD_EDGES) {
      const fromNode = this.nodesById.get(edge.from);
      const toNode = this.nodesById.get(edge.to);
      if (!fromNode || !toNode) continue;

      const pts = [
        new THREE.Vector3(fromNode.x, fromNode.y, fromNode.z),
        ...edge.via.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
        new THREE.Vector3(toNode.x, toNode.y, toNode.z),
      ];
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
      const length = curve.getLength();
      const steps = Math.max(18, Math.ceil(length / 5.5));
      const samples: RoadSample[] = [];

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t).normalize();
        const horizLen = Math.hypot(tan.x, tan.z) || 1;
        // Right vector in XZ plane: cross(forward, up) = (-tz, tx) or ( -tan.z, tan.x )?
        // Forward (0,0,-1) -> right is (+1,0,0) = (-tan.z, tan.x)!
        const rx = -tan.z / horizLen;
        const rz = tan.x / horizLen;

        const sample: RoadSample = {
          x: p.x,
          y: p.y,
          z: p.z,
          tx: tan.x,
          ty: tan.y,
          tz: tan.z,
          rx,
          rz,
          width: edge.width,
          edgeId: edge.id,
          regionId: edge.regionId,
          category: edge.category,
          speedLimitKmh: edge.speedLimitKmh,
          t,
        };
        samples.push(sample);
        this.insertIntoGrid(sample);
      }

      const compiled: CompiledEdge = { edge, curve, length, samples };
      this.compiledEdges.push(compiled);
      this.edgesById.set(edge.id, compiled);

      this.adjacency.get(edge.from)!.push({ to: edge.to, edgeId: edge.id, length });
      this.adjacency.get(edge.to)!.push({ to: edge.from, edgeId: edge.id, length });
    }
  }

  private gridKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private insertIntoGrid(s: RoadSample) {
    const cx = Math.floor(s.x / GRID_CELL);
    const cz = Math.floor(s.z / GRID_CELL);
    const key = this.gridKey(cx, cz);
    let list = this.sampleGrid.get(key);
    if (!list) {
      list = [];
      this.sampleGrid.set(key, list);
    }
    list.push(s);
  }

  /**
   * Returns road-integrated terrain height so roads sit flush on sculpted terrain
   * without clipping or floating.
   */
  public getIntegratedTerrainHeight(x: number, z: number): number {
    const rawH = getRawTerrainHeight(x, z);
    const nearest = this.findNearestSample(x, z);

    let minBlendDist = Infinity;
    let roadY = rawH;

    // Check node decks
    for (const node of WORLD_NODES) {
      const d = Math.hypot(x - node.x, z - node.z) - node.deckRadius;
      if (d < minBlendDist) {
        minBlendDist = d;
        roadY = node.y;
      }
    }

    // Check nearest spline sample
    if (nearest) {
      const d = nearest.dist - nearest.sample.width * 0.52;
      if (d < minBlendDist) {
        minBlendDist = d;
        roadY = nearest.sample.y;
      }
    }

    if (minBlendDist <= 1.5) {
      return roadY - 0.12; // Slightly below asphalt plane to prevent z-fighting
    }
    if (minBlendDist < 26) {
      const t = (minBlendDist - 1.5) / 24.5;
      const smooth = t * t * (3 - 2 * t);
      return THREE.MathUtils.lerp(roadY - 0.12, rawH, smooth);
    }
    return rawH;
  }

  public findNearestSample(
    x: number,
    z: number
  ): { sample: RoadSample; dist: number } | null {
    const cx = Math.floor(x / GRID_CELL);
    const cz = Math.floor(z / GRID_CELL);
    let best: RoadSample | null = null;
    let bestDistSq = Infinity;

    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = this.sampleGrid.get(this.gridKey(cx + dx, cz + dz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          const dSq = (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            best = s;
          }
        }
      }
    }

    if (!best) return null;
    return { sample: best, dist: Math.sqrt(bestDistSq) };
  }

  public queryRoadSurface(x: number, z: number, headingYaw: number): RoadSurfaceQuery {
    // Check intersection / roundabout decks first
    for (const node of WORLD_NODES) {
      const d = Math.hypot(x - node.x, z - node.z);
      if (d <= node.deckRadius + 1.2) {
        return {
          onRoad: true,
          onNodeDeck: true,
          distanceToEdge: 0,
          surfaceY: node.y,
          slopePitch: 0,
          speedLimitKmh: 70,
          roadName: node.name,
          regionId: node.regionId,
        };
      }
    }

    const nearest = this.findNearestSample(x, z);
    if (nearest && nearest.dist <= nearest.sample.width * 0.56) {
      const s = nearest.sample;
      const compiled = this.edgesById.get(s.edgeId)!;
      // Forward vector of car is (-sin(yaw), -cos(yaw))
      const carFx = -Math.sin(headingYaw);
      const carFz = -Math.cos(headingYaw);
      const dirSign = carFx * s.tx + carFz * s.tz >= 0 ? 1 : -1;
      const slopePitch = Math.asin(THREE.MathUtils.clamp(s.ty * dirSign, -0.45, 0.45));

      return {
        onRoad: true,
        onNodeDeck: false,
        distanceToEdge: Math.max(0, nearest.dist - s.width * 0.5),
        surfaceY: s.y,
        slopePitch,
        speedLimitKmh: s.speedLimitKmh,
        roadName: compiled.edge.name,
        regionId: s.regionId,
      };
    }

    const terrainY = this.getIntegratedTerrainHeight(x, z);
    const eps = 2.0;
    const fx = -Math.sin(headingYaw);
    const fz = -Math.cos(headingYaw);
    const hFront = this.getIntegratedTerrainHeight(x + fx * eps, z + fz * eps);
    const hBack = this.getIntegratedTerrainHeight(x - fx * eps, z - fz * eps);
    const slopePitch = Math.atan2(hFront - hBack, eps * 2);

    return {
      onRoad: false,
      onNodeDeck: false,
      distanceToEdge: nearest ? nearest.dist : 999,
      surfaceY: terrainY,
      slopePitch,
      speedLimitKmh: 80,
      roadName: 'Off-Road Terrain',
      regionId: nearest ? nearest.sample.regionId : 'lumiere_city',
    };
  }

  public findNearestNode(x: number, z: number): WorldNode {
    let best = WORLD_NODES[0];
    let bestD = Infinity;
    for (const node of WORLD_NODES) {
      const d = Math.hypot(x - node.x, z - node.z);
      if (d < bestD) {
        bestD = d;
        best = node;
      }
    }
    return best;
  }

  /**
   * A* pathfinding across the interconnected road graph.
   */
  public findAStarRoute(startNodeId: string, goalNodeId: string): RouteResult | null {
    const startNode = this.nodesById.get(startNodeId);
    const goalNode = this.nodesById.get(goalNodeId);
    if (!startNode || !goalNode) return null;

    if (startNodeId === goalNodeId) {
      return {
        nodeIds: [startNodeId],
        points: [{ x: startNode.x, z: startNode.z }],
        totalDistanceMeters: 0,
      };
    }

    const open = new Set<string>([startNodeId]);
    const cameFrom = new Map<string, { prev: string; edgeId: string }>();
    const gScore = new Map<string, number>();
    const fScore = new Map<string, number>();

    for (const n of WORLD_NODES) {
      gScore.set(n.id, Infinity);
      fScore.set(n.id, Infinity);
    }
    gScore.set(startNodeId, 0);
    fScore.set(startNodeId, Math.hypot(goalNode.x - startNode.x, goalNode.z - startNode.z));

    while (open.size > 0) {
      let current = '';
      let bestF = Infinity;
      for (const id of open) {
        const f = fScore.get(id) ?? Infinity;
        if (f < bestF) {
          bestF = f;
          current = id;
        }
      }

      if (current === goalNodeId) {
        const nodeIds: string[] = [current];
        const edgeSeq: { edgeId: string; reverse: boolean }[] = [];
        let cur = current;
        while (cameFrom.has(cur)) {
          const step = cameFrom.get(cur)!;
          const comp = this.edgesById.get(step.edgeId)!;
          edgeSeq.unshift({
            edgeId: step.edgeId,
            reverse: comp.edge.to === step.prev,
          });
          cur = step.prev;
          nodeIds.unshift(cur);
        }

        const points: { x: number; z: number }[] = [];
        for (const item of edgeSeq) {
          const comp = this.edgesById.get(item.edgeId)!;
          const list = item.reverse ? [...comp.samples].reverse() : comp.samples;
          for (let i = 0; i < list.length; i += 2) {
            points.push({ x: list[i].x, z: list[i].z });
          }
          const last = list[list.length - 1];
          points.push({ x: last.x, z: last.z });
        }

        return {
          nodeIds,
          points,
          totalDistanceMeters: Math.round(gScore.get(goalNodeId) ?? 0),
        };
      }

      open.delete(current);
      const neighbors = this.adjacency.get(current) ?? [];
      for (const nb of neighbors) {
        const tentativeG = (gScore.get(current) ?? Infinity) + nb.length;
        if (tentativeG < (gScore.get(nb.to) ?? Infinity)) {
          cameFrom.set(nb.to, { prev: current, edgeId: nb.edgeId });
          gScore.set(nb.to, tentativeG);
          const nbNode = this.nodesById.get(nb.to)!;
          fScore.set(
            nb.to,
            tentativeG + Math.hypot(goalNode.x - nbNode.x, goalNode.z - nbNode.z)
          );
          open.add(nb.to);
        }
      }
    }

    return null;
  }
}

export const roadGraph = new RoadGraphRuntime();
