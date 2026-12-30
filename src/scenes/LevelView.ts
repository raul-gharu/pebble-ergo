import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { MaterialId } from '../config/physics';
import { ExpandedLevel } from '../levels/loader';
import { Surface, WorldGeometry } from '../physics/surfaces';

const MATERIAL_COLORS: Record<MaterialId, { base: number; edge: number; tile: string }> = {
  snow: { base: 0xf3fafc, edge: 0xb8e7f5, tile: 'tile-snow' },
  ice: { base: 0xb8e7f5, edge: 0xf3fafc, tile: 'tile-ice' },
  rock: { base: 0x41718d, edge: 0x72c9ed, tile: 'tile-rock' },
  crystal: { base: 0x427bba, edge: 0x62dccd, tile: 'tile-crystal' },
};

export class LevelView {
  private scene: Phaser.Scene;
  private level: ExpandedLevel;
  private world: WorldGeometry;
  private background: Phaser.GameObjects.TileSprite[] = [];
  private waterGraphics: Phaser.GameObjects.Graphics[] = [];
  private dayTint = new Phaser.Display.Color(255, 255, 255);
  private sunsetTint = new Phaser.Display.Color(255, 190, 150);

  constructor(scene: Phaser.Scene, level: ExpandedLevel, world: WorldGeometry) {
    this.scene = scene;
    this.level = level;
    this.world = world;
  }

  build(): void {
    this.buildBackground();
    this.buildTerrain();
    this.buildWater();
    this.buildDecor();
  }

  private buildBackground(): void {
    const layers = [
      { key: 'bg-sky', factor: 0, y: 0, h: GAME_HEIGHT },
      { key: 'bg-mountains', factor: 0.1, y: 40, h: GAME_HEIGHT - 40 },
      { key: 'bg-glacier', factor: 0.25, y: 70, h: GAME_HEIGHT - 70 },
      { key: 'bg-cliffs', factor: 0.45, y: 100, h: GAME_HEIGHT - 100 },
      { key: 'bg-foreground', factor: 0.65, y: 160, h: GAME_HEIGHT - 160 },
    ];
    layers.forEach((layer, index) => {
      const sprite = this.scene.add.tileSprite(0, layer.y, GAME_WIDTH, layer.h, layer.key)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(-100 + index);
      sprite.setData('factor', layer.factor);
      this.background.push(sprite);
    });
  }

  private buildTerrain(): void {
    for (const surface of this.world.surfaces.values()) {
      if (!surface.render) continue;
      const colours = MATERIAL_COLORS[surface.material];
      // Harbour cargo is jump-through for reliable traversal but keeps a solid
      // visual body rather than the thin one-way platform strip.
      const depth = surface.oneWay && surface.branch !== 'harbour'
        ? 10
        : surface.branch === 'upper' ? 14 : 48;
      const behind = surface.branch === 'upper' ? -2 : 0;
      const strip: Phaser.Math.Vector2[] = [];
      const top: Phaser.Math.Vector2[] = [];
      const count = surface.points.length;
      const upward = surface.normals.every((n) => n.y < -0.15);
      for (let i = 0; i < count; i++) {
        const p = surface.points[i];
        top.push(new Phaser.Math.Vector2(p.x, p.y));
        if (upward) strip.push(new Phaser.Math.Vector2(p.x, p.y + depth));
        else {
          const n = surface.normals[Math.min(i, surface.normals.length - 1)];
          strip.push(new Phaser.Math.Vector2(p.x - n.x * depth, p.y - n.y * depth));
        }
      }
      const polygon = surface.closed ? top : [...top, ...strip.reverse()];
      const bounds = this.boundsOf(polygon);
      if (bounds.width <= 0 || bounds.height <= 0) continue;
      const textureKey = `terrain-${surface.id}`;
      if (this.scene.textures.exists(textureKey)) this.scene.textures.remove(textureKey);
      const texture = this.scene.textures.createCanvas(
        textureKey,
        Math.max(2, Math.ceil(bounds.width)),
        Math.max(2, Math.ceil(bounds.height)),
      );
      if (texture) {
        const ctx = texture.getContext();
        const tile = this.scene.textures.get(colours.tile).getSourceImage() as HTMLImageElement;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.beginPath();
        polygon.forEach((point, index) => {
          const x = point.x - bounds.x;
          const y = point.y - bounds.y;
          if (index === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.clip();
        for (let y = 0; y < bounds.height + 16; y += 16) {
          for (let x = 0; x < bounds.width + 16; x += 16) ctx.drawImage(tile, x, y);
        }
        ctx.restore();
        texture.refresh();
        this.scene.add.image(bounds.x, bounds.y, textureKey).setOrigin(0).setDepth(6 + behind);
      }
      const edge = this.scene.add.graphics().setDepth(7 + behind);
      edge.lineStyle(2, colours.edge, 1);
      edge.strokePoints(top, surface.closed);
    }
  }

  private boundsOf(points: Phaser.Math.Vector2[]): Phaser.Geom.Rectangle {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of points) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    return new Phaser.Geom.Rectangle(minX, minY, maxX - minX + 1, maxY - minY + 1);
  }

  private buildWater(): void {
    for (const volume of this.level.json.water ?? []) {
      const gfx = this.scene.add.graphics().setDepth(12);
      gfx.fillStyle(0x153f71, 0.58);
      gfx.fillRect(volume.x, volume.y, volume.width, volume.height);
      gfx.lineStyle(2, 0x73d9d7, 0.9);
      for (let x = volume.x; x < volume.x + volume.width; x += 24) {
        gfx.lineBetween(x, volume.y, x + 12, volume.y - 2);
        gfx.lineBetween(x + 12, volume.y - 2, x + 24, volume.y);
      }
      this.waterGraphics.push(gfx);
    }
  }

  private buildDecor(): void {
    for (const decor of this.level.json.decor ?? []) {
      const key = decor.sprite;
      if (key === 'waterfall') {
        const animKey = 'waterfall-flow';
        if (!this.scene.anims.exists(animKey)) {
          this.scene.anims.create({
            key: animKey,
            frames: [0, 1, 2, 3].map((i) => ({ key: `waterfall-${i}` })),
            frameRate: 8,
            repeat: -1,
          });
        }
        this.scene.add.sprite(decor.x, decor.y, 'waterfall-0').setOrigin(0.5, 0).setDepth(decor.layer ?? 0).play(animKey);
      } else {
        this.scene.add.image(decor.x, decor.y, key)
          .setOrigin(0.5, 1)
          .setDepth(decor.layer ?? 0)
          .setScale(decor.scale ?? 1)
          .setFlipX(decor.flipX ?? false);
      }
    }
  }

  update(cameraX: number, progress: number): void {
    for (const layer of this.background) {
      const factor = layer.getData('factor') as number;
      layer.tilePositionX = cameraX * factor;
      const tint = Phaser.Display.Color.Interpolate.ColorWithColor(this.dayTint, this.sunsetTint, 100, Math.round(progress * 100));
      layer.setTint(Phaser.Display.Color.GetColor(tint.r, tint.g, tint.b));
    }
  }
}

export function surfaceById(world: WorldGeometry, id: string): Surface {
  const surface = world.surfaces.get(id);
  if (!surface) throw new Error(`Missing surface ${id}`);
  return surface;
}