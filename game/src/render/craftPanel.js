// The crafting satchel: every recipe, what it needs and whether the Warden can make it now.
import { VIEW } from '../config.js';
import { RECIPES, recipeStatus } from '../systems/recipes.js';
import { countItem } from '../systems/inventory.js';
import { ITEMS } from '../world/items.js';
import { drawItemIcon } from './sprites.js';
import { panel, FONT } from './hudStyle.js';

const ROW_H = 40;
const WIDTH = 330;

/** Where each recipe row sits on screen, for drawing and for clicks. */
export function craftLayout() {
  const height = 52 + RECIPES.length * ROW_H;
  const x = VIEW.width - WIDTH - 16;
  const y = Math.max(70, (VIEW.height - 96 - height) / 2 + 20);
  return { x, y, width: WIDTH, height, rows: RECIPES.map((recipe, i) => ({ recipe, x: x + 8, y: y + 44 + i * ROW_H, w: WIDTH - 16, h: ROW_H - 4 })) };
}

export function recipeAt(mx, my) {
  for (const row of craftLayout().rows) if (mx >= row.x && mx <= row.x + row.w && my >= row.y && my <= row.y + row.h) return row.recipe;
  return null;
}

export function drawCraftPanel(ctx, game, mouse, time) {
  const layout = craftLayout();
  const inv = game.player.inventory;
  panel(ctx, layout.x, layout.y, layout.width, layout.height);
  ctx.fillStyle = '#efe2c2';
  ctx.font = `bold 19px ${FONT.title}`;
  ctx.textAlign = 'left';
  ctx.fillText('Craft', layout.x + 16, layout.y + 29);
  ctx.font = `12px ${FONT.body}`;
  ctx.fillStyle = '#b8a888';
  ctx.textAlign = 'right';
  ctx.fillText(game.player.nearFire ? 'Hearth close: cooking open' : 'Tab to close', layout.x + layout.width - 16, layout.y + 28);
  ctx.textAlign = 'left';
  for (const row of layout.rows) {
    const { recipe } = row;
    const status = recipeStatus(recipe, inv, game.player.nearFire);
    const hover = mouse.x >= row.x && mouse.x <= row.x + row.w && mouse.y >= row.y && mouse.y <= row.y + row.h;
    ctx.fillStyle = status.ok ? (hover ? 'rgba(201, 165, 74, 0.35)' : 'rgba(201, 165, 74, 0.14)') : 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(row.x, row.y, row.w, row.h);
    ctx.globalAlpha = status.ok ? 1 : 0.55;
    drawItemIcon(ctx, recipe.makes[0], row.x + 20, row.y + row.h / 2, 26, time);
    ctx.fillStyle = '#efe2c2';
    ctx.font = `bold 14px ${FONT.body}`;
    ctx.fillText(`${ITEMS[recipe.makes[0]].name}${recipe.makes[1] > 1 ? ` x${recipe.makes[1]}` : ''}`, row.x + 40, row.y + 16);
    ctx.font = `11px ${FONT.body}`;
    ctx.fillStyle = status.reason === 'fire' ? '#ffb27a' : '#b8a888';
    ctx.fillText(status.reason === 'fire' ? 'Needs a lit hearth nearby' : recipe.hint, row.x + 40, row.y + 32);
    let nx = row.x + row.w - 8;
    ctx.textAlign = 'right';
    for (const [id, n] of Object.entries(recipe.needs).reverse()) {
      const have = countItem(inv, id);
      ctx.font = `bold 12px ${FONT.body}`;
      ctx.fillStyle = have >= n ? '#cfe8a0' : '#ff8a7a';
      ctx.fillText(`${n}`, nx, row.y + 26);
      nx -= 12;
      drawItemIcon(ctx, id, nx - 6, row.y + 21, 16, time);
      nx -= 20;
    }
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
}
