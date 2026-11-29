/**
 * Chiến trường của trận đánh theo lượt: hai phe dàn hai hàng (trước / sau), quân ta bên trái. Cảnh dựng hoạt ảnh từ danh sách sự kiện máy chủ trả về
 * (tiến đánh, bắn tên, trúng đòn, số sát thương, phòng thủ, bốc cháy, bị loại) rồi mới khớp lại với trạng thái chuẩn. Người chơi bấm vào đơn vị để chọn mục tiêu.
 * Cảnh không tự tính sát thương hay thắng thua: mọi con số đều lấy từ sự kiện của máy chủ.
 */
import Phaser from 'phaser';
import type { TacticsEvent, TacticsUnit, TacticsView } from '@/types/saga';
import type { GameBridge } from './bridge';
import { LOOKS, makeUnits, UNIT } from './pixel';
import { ART_SCALE, makeMapUnits, makeTacticalMap, mapUnitTop } from './cartographic-art';

export const TACTICS_SIZE = { width: 960, height: 540 };
/** Tâm đội hình theo chiều dọc và khoảng cách tối đa giữa hai đơn vị cùng cột */
const MID_Y = 316;
const GAP = 136;
const COL = { ally: { front: 345, back: 175 }, enemy: { front: 615, back: 785 } } as const;
const FONT = 'Manrope_800ExtraBold, "Segoe UI", sans-serif';

/** `top`: tọa độ y (so với chân đơn vị) của đỉnh hình vẽ, để thanh sinh lực và biểu tượng trạng thái nằm ngay trên đầu đơn vị */
interface Piece {
  unit: TacticsUnit; box: Phaser.GameObjects.Container; sprite: Phaser.GameObjects.Image; bar: Phaser.GameObjects.Graphics;
  hpText: Phaser.GameObjects.Text; nameBg: Phaser.GameObjects.Graphics; nameLabel: Phaser.GameObjects.Text;
  ring: Phaser.GameObjects.Ellipse; icons: Phaser.GameObjects.Container; hp: number; x: number; y: number; top: number;
}

export class TacticsScene extends Phaser.Scene {
  private view!: TacticsView;
  private readonly pieces = new Map<string, Piece>();
  private targets = new Set<string>();
  /** Tỉ lệ phóng hình đơn vị: cột càng đông càng thu nhỏ để giữa hai đơn vị còn chỗ cho thanh sinh lực */
  private S = 2.5;
  private playing = false;
  private alive = true;
  private offs: Array<() => void> = [];

  constructor(private readonly bridge: GameBridge) { super('tactics'); }

  create(): void {
    this.view = this.bridge.get<TacticsView>('tactics:view')!;
    makeUnits(this);
    makeMapUnits(this, LOOKS);
    for (const key of this.textures.getTextureKeys()) if (key.startsWith('map_') || key.startsWith('cartographic')) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.backdrop();
    this.layout();
    this.offs = [
      this.bridge.on('tactics:view', (v: TacticsView) => { if (!this.playing) this.sync(v); }),
      this.bridge.on('tactics:targets', (ids: string[]) => { this.targets = new Set(ids); this.rings(); }),
      this.bridge.on('tactics:play', (p: { events: TacticsEvent[]; view: TacticsView }) => { void this.play(p.events, p.view); }),
    ];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.alive = false; this.offs.forEach((off) => off()); this.offs = []; });
    this.sync(this.view);
    this.bridge.emit('tactics:ready');
  }

  private backdrop(): void {
    const { width: w, height: h } = TACTICS_SIZE;
    const isShip = (u: TacticsUnit): boolean => /thuyen|luong/.test(u.cls + u.sprite);
    makeTacticalMap(this, w, h, this.view.units.every(isShip) ? 'river' : this.view.units.some(isShip) ? 'shore' : 'land');
    this.add.image(0, 0, 'cartographic-battle').setOrigin(0).setDisplaySize(w, h);
  }

  /** Vị trí từng đơn vị: mỗi phe hai cột (hàng trước gần giữa sân), các đơn vị cùng cột giãn đều theo chiều dọc */
  private layout(): void {
    const count = (side: string, row: string): number => this.view.units.filter((u) => u.side === side && u.row === row).length;
    const most = Math.max(1, ...(['ally', 'enemy'] as const).flatMap((side) => (['front', 'back'] as const).map((row) => count(side, row))));
    const gap = Math.min(GAP, (most >= 4 ? 304 : 272) / Math.max(1, most - 1));
    this.S = most >= 5 ? 1.75 : most === 4 ? 2 : 2.5;
    const S = this.S;
    const isShip = (u: TacticsUnit): boolean => /thuyen|luong/.test(u.cls + u.sprite);
    const mixed = this.view.units.some(isShip) && !this.view.units.every(isShip);
    for (const side of ['ally', 'enemy'] as const) for (const row of ['front', 'back'] as const) {
      const list = this.view.units.filter((u) => u.side === side && u.row === row);
      list.forEach((u, i) => {
        const similar = list.filter(n => isShip(n) === isShip(u)), index = similar.indexOf(u);
        const x = COL[side][row], y = mixed ? (isShip(u) ? 430 : 210) + (index - (similar.length - 1) / 2) * Math.min(isShip(u) ? 84 : 90, (isShip(u) ? 136 : 164) / Math.max(1, similar.length - 1)) : MID_Y + (i - (list.length - 1) / 2) * gap;
        const ring = this.add.ellipse(0, 4, 34 * S, 10 * S, 0xffd23f, 0).setStrokeStyle(4, 0xffd23f, 0);
        const shade = this.add.ellipse(0, 4, 28 * S, 7 * S, 0x000000, 0.22);
        const key = this.textures.exists(`map_u_${u.sprite}`) ? `map_u_${u.sprite}` : side === 'ally' ? 'map_u_bo' : 'map_u_e_bo';
        const sprite = this.add.image(0, 6, key).setOrigin(0.5, 1).setScale(S / ART_SCALE).setFlipX(side === 'enemy');
        const bar = this.add.graphics();
        const top = 6 - (UNIT - mapUnitTop()) * S;
        const hpText = this.add.text(0, top - 11, `${u.hp}/${u.max_hp}`, { fontFamily: FONT, fontSize: '12px', color: '#ffffff', stroke: '#10192b', strokeThickness: 3 }).setOrigin(0.5);
        const nameY = 20;
        const nameBg = this.add.graphics();
        const nameLabel = this.add.text(0, nameY, u.name, { fontFamily: FONT, fontSize: most >= 4 ? '11.5px' : '12.5px', color: '#fff8e7' }).setOrigin(0.5);
        const icons = this.add.container(0, top - 34);
        // không đặt kích thước cho container: vùng bấm bên dưới tính đúng theo gốc của đơn vị (chân hình), không bị Phaser dịch đi nửa kích thước
        const box = this.add.container(x, y, [ring, shade, sprite, bar, hpText, nameBg, nameLabel, icons]).setDepth(y);
        box.setInteractive(new Phaser.Geom.Rectangle(-64, -(32 * S + 20), 128, 34 * S + 56), Phaser.Geom.Rectangle.Contains);
        box.on('pointerdown', () => this.bridge.emit(this.targets.has(u.id) ? 'tactics:pick' : 'tactics:inspect', u.id));
        box.on('pointerover', () => { this.input.setDefaultCursor(this.targets.has(u.id) ? 'crosshair' : 'pointer'); });
        box.on('pointerout', () => { this.input.setDefaultCursor('default'); });
        this.pieces.set(u.id, { unit: u, box, sprite, bar, hpText, nameBg, nameLabel, ring, icons, hp: u.hp, x, y, top });
      });
    }
  }

  private drawName(p: Piece, actorId: string | null): void {
    const target = this.targets.has(p.unit.id);
    const active = p.unit.id === actorId;
    const nw = Math.max(66, Math.min(148, p.nameLabel.width + 16));
    const nh = Math.max(19, p.nameLabel.height + 5);
    const fill = p.unit.side === 'ally' ? 0x163226 : 0x451a1d;
    const border = target ? 0xef4040 : active ? 0xffd23f : p.unit.side === 'ally' ? 0x58b878 : 0xd46a63;
    p.nameBg.clear();
    p.nameBg.fillStyle(fill, 0.92).fillRoundedRect(-nw / 2, p.nameLabel.y - nh / 2, nw, nh, 7);
    p.nameBg.lineStyle(target || active ? 2 : 1.2, border, 0.95).strokeRoundedRect(-nw / 2, p.nameLabel.y - nh / 2, nw, nh, 7);
    p.nameLabel.setColor(active ? '#ffe792' : '#fff8e7');
  }

  private drawBar(p: Piece): void {
    const w = 84, ratio = Math.max(0, p.hp / Math.max(1, p.unit.max_hp));
    p.bar.clear();
    p.bar.fillStyle(0x18233d, 0.92).fillRoundedRect(-w / 2 - 2, p.top - 19, w + 4, 16, 6);
    p.bar.fillStyle(ratio > 0.5 ? 0x34b354 : ratio > 0.25 ? 0xf5a623 : 0xef4040, 1).fillRoundedRect(-w / 2, p.top - 17, Math.max(2, w * ratio), 12, 4);
    p.hpText.setText(`${p.hp}/${p.unit.max_hp}`).setPosition(0, p.top - 11);
  }

  private drawIcons(p: Piece): void {
    p.icons.removeAll(true);
    const list: string[] = [];
    if (p.unit.guard || p.unit.fx.includes('cover')) list.push('fx_shield');
    if (p.unit.burn > 0) list.push('fx_flame');
    if (p.unit.fx.includes('rally')) list.push('fx_star');
    if (p.unit.fx.includes('stun') || p.unit.fx.includes('weak')) list.push('fx_alert');
    list.forEach((key, i) => p.icons.add(this.add.image((i - (list.length - 1) / 2) * 22, 0, key).setScale(2)));
  }

  private rings(): void {
    const actor = this.view.actor?.id ?? null;
    for (const [id, p] of this.pieces) {
      const target = this.targets.has(id);
      p.ring.setStrokeStyle(4, target ? 0xef4040 : 0xffd23f, target || id === actor ? 1 : 0);
      this.tweens.killTweensOf(p.ring);
      p.ring.setScale(1);
      if (target) this.tweens.add({ targets: p.ring, scale: 1.14, duration: 420, yoyo: true, repeat: -1 });
      this.drawName(p, actor);
    }
  }

  /** Khớp cảnh với trạng thái chuẩn của máy chủ (sau khi hoạt ảnh xong, hoặc khi tải lại giữa trận) */
  private sync(v: TacticsView): void {
    this.view = v;
    for (const u of v.units) {
      const p = this.pieces.get(u.id);
      if (!p) continue;
      p.unit = u;
      p.hp = u.hp;
      p.box.setVisible(u.alive).setAlpha(1).setPosition(p.x, p.y);
      p.sprite.setAngle(0).clearTint();
      this.drawBar(p);
      this.drawIcons(p);
    }
    this.rings();
  }

  private wait(ms: number): Promise<void> { return new Promise((resolve) => { this.time.delayedCall(ms, () => resolve()); }); }
  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> { return new Promise((resolve) => { this.tweens.add({ ...config, onComplete: () => resolve() }); }); }

  private float(p: Piece, label: string, color: string): void {
    const t = this.add.text(p.x, p.y + p.top - 30, label, { fontFamily: FONT, fontSize: '30px', color, stroke: '#1e2a4a', strokeThickness: 6 }).setOrigin(0.5).setDepth(9000);
    this.tweens.add({ targets: t, y: t.y - 46, alpha: 0, duration: 820, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }

  private async struck(p: Piece, dmg: number, hp: number, tone = '#ffffff'): Promise<void> {
    p.hp = hp;
    this.drawBar(p);
    p.sprite.setTint(0xff6b6b);
    if (dmg > 0) this.float(p, `-${dmg}`, tone);
    await this.tween({ targets: p.box, x: p.x + (p.unit.side === 'ally' ? -10 : 10), duration: 60, yoyo: true, repeat: 1 });
    p.sprite.clearTint();
  }

  private async one(e: TacticsEvent): Promise<void> {
    const a = e.unit ? this.pieces.get(e.unit) : undefined;
    const b = e.target ? this.pieces.get(e.target) : undefined;
    if (e.t === 'attack' && a && b) {
      if (a.unit.ranged) {
        const arrow = this.add.image(a.x, a.y - 60, 'fx_arrow').setScale(3).setDepth(9000).setFlipX(a.unit.side === 'enemy');
        await this.tween({ targets: arrow, x: b.x, y: b.y - 50, duration: 230, ease: 'Quad.easeIn' });
        arrow.destroy();
      } else {
        const dir = a.unit.side === 'ally' ? 1 : -1;
        await this.tween({ targets: a.box, x: b.x - dir * 96, y: b.y, duration: 190, ease: 'Quad.easeOut' });
        this.tweens.add({ targets: a.box, x: a.x, y: a.y, duration: 240, delay: 90, ease: 'Quad.easeInOut' });
      }
      await this.struck(b, e.dmg ?? 0, e.hp ?? b.hp, e.adv ? '#ffd23f' : e.guarded ? '#bfe0ff' : '#ffffff');
      await this.wait(160);
    } else if (e.t === 'skill' && a) {
      const flash = this.add.image(a.x, a.y - 60, 'fx_star').setScale(7).setDepth(9000).setAlpha(0.95);
      this.tweens.add({ targets: flash, scale: 12, alpha: 0, angle: 90, duration: 420, onComplete: () => flash.destroy() });
      await this.tween({ targets: a.box, y: a.y - 16, duration: 120, yoyo: true });
      for (const hit of e.hits ?? []) {
        const p = this.pieces.get(hit.id);
        if (!p) continue;
        if (hit.heal) { p.hp = hit.hp; this.drawBar(p); this.float(p, `+${hit.heal}`, '#7ee28a'); }
        else if (hit.dmg > 0) void this.struck(p, hit.dmg, hit.hp, '#ffd23f');
        else if (hit.status) this.float(p, hit.status === 'rally' ? '▲' : hit.status === 'cover' ? '◆' : '✦', '#ffd23f');
        await this.wait(110);
      }
      await this.wait(260);
    } else if (e.t === 'defend' && a) {
      const shield = this.add.image(a.x, a.y - 60, 'fx_shield').setScale(5).setDepth(9000);
      await this.tween({ targets: shield, scale: 7, alpha: 0, duration: 380 });
      shield.destroy();
    } else if (e.t === 'fx' && a) {
      const icon = this.add.image(a.x, a.y - 60, e.status === 'burn' ? 'fx_flame' : 'fx_alert').setScale(4).setDepth(9000);
      this.tweens.add({ targets: icon, y: icon.y - 26, alpha: 0, duration: 520, onComplete: () => icon.destroy() });
      await this.struck(a, e.dmg ?? 0, e.hp ?? a.hp, '#ffb347');
    } else if (e.t === 'skip' && a) {
      this.float(a, '✦ ✦', '#ffd23f');
      await this.wait(320);
    } else if (e.t === 'down' && a) {
      await this.tween({ targets: a.sprite, angle: a.unit.side === 'ally' ? -80 : 80, duration: 260 });
      await this.tween({ targets: a.box, alpha: 0, duration: 260 });
      a.box.setVisible(false);
    } else if (e.t === 'stratagem') {
      if (!this.bridge.get<boolean>('game:calm')) this.cameras.main.flash(260, 255, 210, 63);
      await this.wait(300);
    } else if (e.t === 'round') await this.wait(220);
  }

  private async play(events: TacticsEvent[], view: TacticsView): Promise<void> {
    this.playing = true;
    this.targets = new Set();
    this.rings();
    for (const e of events) {
      if (!this.alive) return;
      this.bridge.emit('tactics:event', e);
      await this.one(e);
    }
    if (!this.alive) return;
    this.playing = false;
    this.sync(view);
    this.bridge.emit('tactics:played');
  }
}
