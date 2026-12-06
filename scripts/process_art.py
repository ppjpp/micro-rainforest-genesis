#!/usr/bin/env python3
"""
Extracts clean transparent WebP sprites and backdrops from Style A raw illustrations,
and builds the +4px soft moss overhang mask + 75x134 upward-surface topgrid for GDD v3.5.
"""
from __future__ import annotations
from collections import deque
import json
from pathlib import Path
import random
from PIL import Image, ImageFilter

RAW_DIR = Path("/Users/ppjpp/.gemini/antigravity/brain/043ef70d-74e3-4ee8-9162-bc4991a7e8fa")
OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "critical"


def latest_match(pattern: str) -> Path:
    matches = sorted(RAW_DIR.glob(pattern))
    if not matches:
        raise FileNotFoundError(f"No raw art matching {pattern} in {RAW_DIR}")
    return matches[-1]


def is_bg_pixel(r: int, g: int, b: int) -> bool:
    hi = max(r, g, b)
    lo = min(r, g, b)
    return lo >= 224 and (hi - lo) <= 28


def floodfill_transparent(im: Image.Image) -> Image.Image:
    rgba = im.convert("RGBA")
    w, h = rgba.size
    px = list(rgba.getdata())
    n = w * h
    visited = bytearray(n)
    bg = bytearray(n)

    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            idx = y * w + x
            if not visited[idx]:
                r, g, b, _ = px[idx]
                if is_bg_pixel(r, g, b):
                    visited[idx] = 1
                    bg[idx] = 1
                    q.append(idx)
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not visited[idx]:
                r, g, b, _ = px[idx]
                if is_bg_pixel(r, g, b):
                    visited[idx] = 1
                    bg[idx] = 1
                    q.append(idx)

    while q:
        idx = q.popleft()
        x = idx % w
        y = idx // w
        if x > 0:
            ni = idx - 1
            if not visited[ni]:
                visited[ni] = 1
                r, g, b, _ = px[ni]
                if is_bg_pixel(r, g, b):
                    bg[ni] = 1
                    q.append(ni)
        if x + 1 < w:
            ni = idx + 1
            if not visited[ni]:
                visited[ni] = 1
                r, g, b, _ = px[ni]
                if is_bg_pixel(r, g, b):
                    bg[ni] = 1
                    q.append(ni)
        if y > 0:
            ni = idx - w
            if not visited[ni]:
                visited[ni] = 1
                r, g, b, _ = px[ni]
                if is_bg_pixel(r, g, b):
                    bg[ni] = 1
                    q.append(ni)
        if y + 1 < h:
            ni = idx + w
            if not visited[ni]:
                visited[ni] = 1
                r, g, b, _ = px[ni]
                if is_bg_pixel(r, g, b):
                    bg[ni] = 1
                    q.append(ni)

    out = []
    for idx, (r, g, b, _) in enumerate(px):
        if bg[idx]:
            out.append((0, 0, 0, 0))
            continue
        x = idx % w
        y = idx // w
        adj_bg = 0
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and bg[ny * w + nx]:
                adj_bg += 1
        if adj_bg > 0 and min(r, g, b) > 195:
            alpha = max(40, int(255 * (1.0 - adj_bg * 0.18)))
            out.append((max(0, r - 28), max(0, g - 28), max(0, b - 28), alpha))
        else:
            out.append((r, g, b, 255))

    res = Image.new("RGBA", (w, h))
    res.putdata(out)
    return res


def clear_lower_stem_gaps(rgba: Image.Image) -> Image.Image:
    w, h = rgba.size
    px = list(rgba.getdata())
    y_start = int(h * 0.48)
    out = []
    for idx, (r, g, b, a) in enumerate(px):
        y = idx // w
        if a > 0 and y >= y_start and min(r, g, b) >= 225 and (max(r, g, b) - min(r, g, b)) <= 24:
            out.append((0, 0, 0, 0))
        else:
            out.append((r, g, b, a))
    res = Image.new("RGBA", (w, h))
    res.putdata(out)
    return res


def find_clean_split(im: Image.Image, axis: str, approx_frac: float, span: tuple[int, int] | None = None) -> int:
    """Finds the cleanest pure-white line near approx_frac along 'x' (vertical cut) or 'y' (horizontal cut)."""
    rgb = im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    if axis == "x":
        center = int(w * approx_frac)
        lo = max(0, center - int(w * 0.08))
        hi = min(w - 1, center + int(w * 0.08))
        y0, y1 = span if span else (0, h)
        best_pos = center
        best_score = 10**9
        for x in range(lo, hi + 1):
            score = sum(1 for y in range(y0, y1, 2) if min(px[x, y]) < 225)
            if score < best_score:
                best_score = score
                best_pos = x
        return best_pos
    else:
        center = int(h * approx_frac)
        lo = max(0, center - int(h * 0.08))
        hi = min(h - 1, center + int(h * 0.08))
        x0, x1 = span if span else (0, w)
        best_pos = center
        best_score = 10**9
        for y in range(lo, hi + 1):
            score = sum(1 for x in range(x0, x1, 2) if min(px[x, y]) < 225)
            if score < best_score:
                best_score = score
                best_pos = y
        return best_pos


FRONT_ROCK_SPECS = [
    {
        "id": "rock_mid_ledge",
        "sprite": "./critical/sprites/rock_mid_ledge.webp",
        "file": "rock_mid_ledge.webp",
        "x": 186,
        "y": 422,
        "scale": 0.44,
        "anchorX": 0.5,
        "anchorY": 0.85,
    },
    {
        "id": "rock_fg_left",
        "sprite": "./critical/sprites/rock_fg_left.webp",
        "file": "rock_fg_left.webp",
        "x": 84,
        "y": 492,
        "scale": 0.48,
        "anchorX": 0.5,
        "anchorY": 0.85,
    },
    {
        "id": "rock_fg_right",
        "sprite": "./critical/sprites/rock_fg_right.webp",
        "file": "rock_fg_right.webp",
        "x": 282,
        "y": 498,
        "scale": 0.48,
        "anchorX": 0.5,
        "anchorY": 0.85,
    },
]


def crop_above_caption(im: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    """
    Crops a grid cell and cleanly strips any bottom caption text band sitting below a white gutter.
    """
    cell = im.crop(box).convert("RGB")
    w, h = cell.size
    px = cell.load()

    def row_has_ink(y: int) -> bool:
        ink = 0
        for x in range(0, w, 2):
            if min(px[x, y]) < 210:
                ink += 1
        return ink >= 3

    y = h - 1
    # 1. Skip bottom trailing white margin
    while y >= 0 and not row_has_ink(y):
        y -= 1
    bottom_ink_end = y
    if y < 0:
        return cell

    # 2. Measure contiguous bottom ink band (caption text is typically <= 14% of cell height)
    while y >= 0 and row_has_ink(y):
        y -= 1
    band_height = bottom_ink_end - y
    if band_height <= int(h * 0.14):
        # Verify there is a white gutter above the caption band before main sprite
        gutter_y = y
        while gutter_y >= 0 and not row_has_ink(gutter_y):
            gutter_y -= 1
        if (y - gutter_y) >= 8 and gutter_y > int(h * 0.25):
            # Cut cleanly inside the white gutter below the sprite and above the caption
            cut_y = min(y + 1, max(gutter_y + 4, (y + gutter_y) // 2))
            return cell.crop((0, 0, w, cut_y))
    return cell


def trim_and_resize(im: Image.Image, max_size: tuple[int, int]) -> Image.Image:
    bbox = im.getbbox()
    if bbox:
        pad = 6
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(im.width, bbox[2] + pad)
        y1 = min(im.height, bbox[3] + pad)
        im = im.crop((x0, y0, x1, y1))
    im.thumbnail(max_size, Image.Resampling.LANCZOS)
    return im


def build_paper_grain(size: int = 256) -> Image.Image:
    rng = random.Random(42)
    img = Image.new("RGBA", (size, size))
    pixels = []
    for y in range(size):
        for x in range(size):
            n = rng.randint(-12, 12) + (4 if (x + y) % 7 == 0 else -2)
            v_r = max(0, min(255, 240 + n))
            v_g = max(0, min(255, 236 + n))
            v_b = max(0, min(255, 224 + n))
            pixels.append((v_r, v_g, v_b, 26))
    img.putdata(pixels)
    return img.filter(ImageFilter.GaussianBlur(radius=0.5))


def compute_upward_grid(rgba: Image.Image, cols: int = 75, rows: int = 134, max_y_frac: float = 1.0) -> list[int]:
    w, h = rgba.size
    alpha = rgba.getchannel("A")
    a_px = alpha.load()
    rgb_px = rgba.convert("RGB").load()
    grid: list[int] = []
    for gy in range(rows):
        cy = min(h - 1, int((gy + 0.5) * h / rows))
        rel_y = (gy + 0.5) / rows
        for gx in range(cols):
            if rel_y >= max_y_frac:
                grid.append(0)
                continue
            cx = min(w - 1, int((gx + 0.5) * w / cols))
            if a_px[cx, cy] < 80:
                grid.append(0)
                continue
            air_above = any(a_px[cx, max(0, cy - dy)] < 50 for dy in range(1, 26, 2))
            air_below = any(a_px[cx, min(h - 1, cy + dy)] < 50 for dy in range(1, 20, 2))
            r, g, b = rgb_px[cx, cy]
            lum = 0.299 * r + 0.587 * g + 0.114 * b

            if air_below and not air_above:
                grid.append(0)
            elif air_above:
                grid.append(1)
            elif lum >= 96:
                grid.append(1)
            else:
                grid.append(0)
    return grid


def build_hardscape_moss_assets(hs_rgba: Image.Image) -> None:
    """
    1. Builds +4px dilated soft overhang moss masks for BOTH back core hardscape and front rock ledges.
    2. Builds a unified 75x134 upward-surface topgrid:
       - 2 = upward top surface on foreground rock layer (takes priority where front rocks overlap back)
       - 1 = upward top surface on back hardscape layer
       - 0 = blocked (air, rock/branch underside, below waterline, or deep vertical shadow)
    """
    w, h = hs_rgba.size
    alpha = hs_rgba.getchannel("A")
    dilated_alpha = alpha.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(radius=1.2))
    mask_im = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    mask_im.putalpha(dilated_alpha)
    mask_im.save(OUT_DIR / "tank1_hardscape_1_mossmask.webp", "WEBP", quality=85, method=6)

    # Composite foreground rock ledges onto a 750x1334 canvas aligned identically to RainforestStage
    front_hs = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sprites_dir = OUT_DIR / "sprites"
    front_rock_payload = []
    scale_x = w / 342.0
    scale_y = h / 510.0

    for spec in FRONT_ROCK_SPECS:
        rock_im = Image.open(sprites_dir / spec["file"]).convert("RGBA")
        rw, rh = rock_im.size
        disp_w = rw * spec["scale"]
        disp_h = rh * spec["scale"]
        px_w = max(1, int(round(disp_w * scale_x)))
        px_h = max(1, int(round(disp_h * scale_y)))
        rock_scaled = rock_im.resize((px_w, px_h), Image.Resampling.LANCZOS)

        anchor_px_x = (spec["x"] - 16.0) * scale_x
        anchor_px_y = (spec["y"] - 74.0) * scale_y
        paste_x = int(round(anchor_px_x - px_w * spec["anchorX"]))
        paste_y = int(round(anchor_px_y - px_h * spec["anchorY"]))
        if paste_x >= 0 and paste_y >= 0:
            front_hs.alpha_composite(rock_scaled, (paste_x, paste_y))
        else:
            crop_x = max(0, -paste_x)
            crop_y = max(0, -paste_y)
            sub = rock_scaled.crop((crop_x, crop_y, px_w, px_h))
            front_hs.alpha_composite(sub, (max(0, paste_x), max(0, paste_y)))

        front_rock_payload.append({
            "id": spec["id"],
            "sprite": spec["sprite"],
            "x": spec["x"],
            "y": spec["y"],
            "scale": spec["scale"],
            "anchorX": spec["anchorX"],
            "anchorY": spec["anchorY"],
        })

    front_alpha = front_hs.getchannel("A")
    front_dilated = front_alpha.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(radius=1.2))
    front_mask_im = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    front_mask_im.putalpha(front_dilated)
    front_mask_im.save(OUT_DIR / "tank1_hardscape_front_mossmask.webp", "WEBP", quality=85, method=6)

    data_dir = Path(__file__).resolve().parent.parent / "src" / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    (data_dir / "tank1_front_rocks.json").write_text(json.dumps(front_rock_payload, indent=2), encoding="utf-8")

    # Above waterline limit: (472 - 12 - 74) / 510 = 386 / 510 ~= 0.7568
    water_max_frac = (472.0 - 12.0 - 74.0) / 510.0
    cols, rows = 75, 134
    back_grid = compute_upward_grid(hs_rgba, cols, rows, water_max_frac)
    front_grid = compute_upward_grid(front_hs, cols, rows, water_max_frac)
    front_a_px = front_alpha.load()

    merged_grid: list[int] = []
    for idx in range(cols * rows):
        gx = idx % cols
        gy = idx // cols
        cx = min(w - 1, int((gx + 0.5) * w / cols))
        cy = min(h - 1, int((gy + 0.5) * h / rows))
        # Front rocks occlude back hardscape underneath them
        if front_a_px[cx, cy] >= 80:
            merged_grid.append(2 if front_grid[idx] == 1 else 0)
        else:
            merged_grid.append(1 if back_grid[idx] == 1 else 0)

    payload = {"cols": cols, "rows": rows, "grid": merged_grid}
    (data_dir / "tank1_topgrid.json").write_text(json.dumps(payload), encoding="utf-8")


def strip_detached_small_components(rgba: Image.Image) -> Image.Image:
    """
    Removes detached caption letters and stray margin fragments after floodfill,
    keeping the main creature and any sizable overlapping parts while discarding
    small isolated components below or far outside the main sprite's vertical span.
    """
    w, h = rgba.size
    alpha = rgba.getchannel("A")
    a_px = list(alpha.getdata())
    n = w * h
    comp_id = [-1] * n
    comps: list[tuple[int, int, int, int, int, list[int]]] = []  # (area, x0, y0, x1, y1, indices)

    for i in range(n):
        if a_px[i] <= 24 or comp_id[i] != -1:
            continue
        q = deque([i])
        comp_id[i] = len(comps)
        indices: list[int] = []
        x0, y0, x1, y1 = w, h, -1, -1
        while q:
            cur = q.popleft()
            indices.append(cur)
            cx = cur % w
            cy = cur // w
            if cx < x0:
                x0 = cx
            if cx > x1:
                x1 = cx
            if cy < y0:
                y0 = cy
            if cy > y1:
                y1 = cy
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1)):
                nx, ny = cx + dx, cy + dy
                if 0 <= nx < w and 0 <= ny < h:
                    ni = ny * w + nx
                    if comp_id[ni] == -1 and a_px[ni] > 24:
                        comp_id[ni] = len(comps)
                        q.append(ni)
        comps.append((len(indices), x0, y0, x1, y1, indices))

    if not comps:
        return rgba
    main_idx = max(range(len(comps)), key=lambda idx: comps[idx][0])
    main_area, _, my0, _, my1, _ = comps[main_idx]

    keep = bytearray(n)
    for idx, (area, _, y0, _, y1, indices) in enumerate(comps):
        overlaps_main_y = y0 <= my1 - 2 and y1 >= my0 and y1 < int(h * 0.84)
        if idx == main_idx or area >= main_area * 0.08 or (overlaps_main_y and area >= 60):
            for p in indices:
                keep[p] = 1

    px = list(rgba.getdata())
    out = [px[i] if keep[i] else (0, 0, 0, 0) for i in range(n)]
    res = Image.new("RGBA", (w, h))
    res.putdata(out)
    return res


def save_crop(
    im: Image.Image,
    box: tuple[int, int, int, int],
    max_sz: tuple[int, int],
    out_name: str,
    flip_x: bool = False,
    strip_caption: bool = False,
) -> None:
    part = floodfill_transparent(im.crop(box))
    if strip_caption:
        part = strip_detached_small_components(part)
    part = trim_and_resize(part, max_sz)
    if flip_x:
        part = part.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    part.save(OUT_DIR / "sprites" / out_name, "WEBP", quality=88, method=6)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sprites_dir = OUT_DIR / "sprites"
    sprites_dir.mkdir(parents=True, exist_ok=True)

    # 1. Paper grain
    build_paper_grain(256).save(OUT_DIR / "paper_grain.webp", "WEBP", quality=88, method=6)

    # 2. Neutral lightless forest backdrop (v3.5 fix: zero baked sunbeams!)
    bg_path = latest_match("raw_v35_bg_neutral_*.jpg")
    bg_raw = Image.open(bg_path).convert("RGB")
    bg_resized = bg_raw.resize((750, 1344), Image.Resampling.LANCZOS).crop((0, 5, 750, 1339))
    bg_resized.save(OUT_DIR / "tank1_bg_shared.webp", "WEBP", quality=85, method=6)

    # 3. Hardscape assembly + moss overhang mask + upward-surface topgrid
    hs_raw = Image.open(RAW_DIR / "raw_tank1_hardscape_1_1796488067839.jpg")
    hs_rgba = floodfill_transparent(hs_raw).resize((750, 1344), Image.Resampling.LANCZOS).crop((0, 5, 750, 1339))
    hs_rgba.save(OUT_DIR / "tank1_hardscape_1.webp", "WEBP", quality=86, method=6)

    # 4. Starter plants sheet (re-verify clean splits)
    plants_raw = Image.open(RAW_DIR / "raw_starter_plants_1796488068382.jpg")
    plant_crops = {
        "plant_wangwen": ((0, 0, 535, 490), (260, 220)),
        "plant_shihu": ((540, 0, 1024, 630), (280, 320)),
        "bromeliad_back": ((0, 500, 520, 1024), (270, 270)),
        "bromeliad_front": ((530, 650, 1024, 1024), (240, 180)),
    }
    for name, (box, max_sz) in plant_crops.items():
        part = floodfill_transparent(plants_raw.crop(box))
        if name == "plant_shihu":
            part = clear_lower_stem_gaps(part)
        part = trim_and_resize(part, max_sz)
        part.save(sprites_dir / f"{name}.webp", "WEBP", quality=88, method=6)

    # 5. Starter critters sheet
    critters_raw = Image.open(RAW_DIR / "raw_starter_critters_1796488068175.jpg")
    critter_crops = {
        "frog_blue_idle": ((0, 0, 405, 424), (160, 160)),
        "frog_blue_sing": ((405, 0, 815, 424), (170, 160)),
        "animal_yinghuaxia": ((815, 0, 1264, 424), (120, 90)),
        "plant_buyingcao": ((0, 424, 415, 848), (220, 220)),
        "deco_mushroom": ((415, 424, 755, 848), (150, 175)),
        "moss_1": ((755, 424, 1005, 848), (128, 110)),
        "moss_2": ((1005, 424, 1264, 848), (128, 110)),
    }
    for name, (box, max_sz) in critter_crops.items():
        save_crop(critters_raw, box, max_sz, f"{name}.webp")

    # 6. Frog & Moss & Top Device upgrade sheets (Wave 1)
    fm_crouch_raw = Image.open(RAW_DIR / "raw_v35_frog_moss_sheet_1796521437694.jpg")
    fc_w, fc_h = fm_crouch_raw.size
    crouch_x = find_clean_split(fm_crouch_raw, "x", 0.34, (0, fc_h // 2))
    crouch_y = find_clean_split(fm_crouch_raw, "y", 0.50, (0, crouch_x))
    save_crop(fm_crouch_raw, (0, 0, crouch_x, crouch_y), (165, 140), "frog_blue_crouch.webp")

    fm_main_raw = Image.open(RAW_DIR / "raw_v35_frog_moss_sheet_1796521402741.jpg")
    fm_w, fm_h = fm_main_raw.size
    fm_y = find_clean_split(fm_main_raw, "y", 0.50)
    fm_x1_top = find_clean_split(fm_main_raw, "x", 0.33, (0, fm_y))
    fm_x2_top = find_clean_split(fm_main_raw, "x", 0.66, (0, fm_y))
    fm_x1_bot = find_clean_split(fm_main_raw, "x", 0.33, (fm_y, fm_h))
    fm_x2_bot = find_clean_split(fm_main_raw, "x", 0.66, (fm_y, fm_h))

    save_crop(fm_main_raw, (fm_x1_top, 0, fm_x2_top, fm_y), (175, 165), "frog_blue_jump.webp")
    save_crop(fm_main_raw, (fm_x2_top, 0, fm_w, fm_y), (280, 90), "device_matte_black.webp")
    save_crop(fm_main_raw, (0, fm_y, fm_x1_bot, fm_h), (140, 120), "moss_plush.webp")
    save_crop(fm_main_raw, (fm_x1_bot, fm_y, fm_x2_bot, fm_h), (160, 120), "moss_blanket.webp")
    save_crop(fm_main_raw, (fm_x2_bot, fm_y, fm_w, fm_h), (150, 115), "moss_fringe.webp")

    # 7. Full plants sheet (Wave 1)
    fp_raw = Image.open(latest_match("raw_v35_full_plants_sheet_*.jpg"))
    fp_w, fp_h = fp_raw.size
    fp_y = find_clean_split(fp_raw, "y", 0.50)
    fp_xt = find_clean_split(fp_raw, "x", 0.50, (0, fp_y))
    fp_xb = find_clean_split(fp_raw, "x", 0.50, (fp_y, fp_h))

    save_crop(fp_raw, (0, 0, fp_xt, fp_y), (280, 320), "plant_bili.webp")
    save_crop(fp_raw, (fp_xt, 0, fp_w, fp_y), (250, 230), "plant_baoshilan.webp")
    save_crop(fp_raw, (0, fp_y, fp_xb, fp_h), (230, 230), "plant_shuirong.webp")
    save_crop(fp_raw, (fp_xb, fp_y, fp_w, fp_h), (200, 150), "plant_mosiqiu.webp")

    # 8. Full critters sheet (Wave 2)
    cr_raw = Image.open(latest_match("raw_v35_full_critters_sheet_*.jpg"))
    cr_w, cr_h = cr_raw.size
    cr_y = find_clean_split(cr_raw, "y", 0.50)
    cr_x1t = find_clean_split(cr_raw, "x", 0.34, (0, cr_y))
    cr_x2t = find_clean_split(cr_raw, "x", 0.67, (0, cr_y))
    cr_x1b = find_clean_split(cr_raw, "x", 0.34, (cr_y, cr_h))
    cr_x2b = find_clean_split(cr_raw, "x", 0.67, (cr_y, cr_h))

    save_crop(cr_raw, (0, 0, cr_x1t, cr_y), (140, 110), "animal_shufu.webp")
    save_crop(cr_raw, (cr_x1t, 0, cr_x2t, cr_y), (165, 165), "treefrog_awake.webp")
    save_crop(cr_raw, (cr_x2t, 0, cr_w, cr_y), (150, 120), "treefrog_sleep.webp")
    save_crop(cr_raw, (0, cr_y, cr_x1b, cr_h), (120, 80), "animal_dengyu.webp")
    save_crop(cr_raw, (cr_x1b, cr_y, cr_x2b, cr_h), (130, 110), "animal_luo.webp")
    # Standardize yellow frog idle facing RIGHT (raw faces left) to match blue frog + motion sheet
    save_crop(cr_raw, (cr_x2b, cr_y, cr_w, cr_h), (160, 160), "frog_yellow_idle.webp", flip_x=True)

    # 9. Decos sheet (Wave 2)
    dc_raw = Image.open(latest_match("raw_v35_decos_sheet_*.jpg"))
    dc_w, dc_h = dc_raw.size
    dc_y = find_clean_split(dc_raw, "y", 0.50)
    dc_xt = find_clean_split(dc_raw, "x", 0.50, (0, dc_y))
    dc_xb = find_clean_split(dc_raw, "x", 0.50, (dc_y, dc_h))

    save_crop(dc_raw, (0, 0, dc_xt, dc_y), (220, 200), "deco_stairs.webp")
    save_crop(dc_raw, (dc_xt, 0, dc_w, dc_y), (210, 150), "deco_leaves.webp")
    save_crop(dc_raw, (0, dc_y, dc_xb, dc_h), (240, 170), "deco_bridge.webp")
    save_crop(dc_raw, (dc_xb, dc_y, dc_w, dc_h), (200, 170), "deco_fogstone.webp")

    # 10. Motion Patch Sheet (yellow frog crouch/jump, blue frog sleep, isopod front/ball, snail front)
    mp_raw = Image.open(latest_match("raw_v35_motion_patch_*.jpg"))
    mp_w, mp_h = mp_raw.size
    mp_y = find_clean_split(mp_raw, "y", 0.50)
    mp_x1t = find_clean_split(mp_raw, "x", 0.33, (0, mp_y))
    mp_x2t = find_clean_split(mp_raw, "x", 0.67, (0, mp_y))
    mp_x1b = find_clean_split(mp_raw, "x", 0.33, (mp_y, mp_h))
    mp_x2b = find_clean_split(mp_raw, "x", 0.67, (mp_y, mp_h))

    save_crop(mp_raw, (0, 0, mp_x1t, mp_y), (165, 140), "frog_yellow_crouch.webp", strip_caption=True)
    save_crop(mp_raw, (mp_x1t, 0, mp_x2t, mp_y), (175, 165), "frog_yellow_jump.webp", strip_caption=True)
    save_crop(mp_raw, (mp_x2t, 0, mp_w, mp_y), (155, 130), "frog_blue_sleep.webp", strip_caption=True)
    save_crop(mp_raw, (0, mp_y, mp_x1b, mp_h), (120, 110), "isopod_front.webp", strip_caption=True)
    save_crop(mp_raw, (mp_x1b, mp_y, mp_x2b, mp_h), (115, 115), "isopod_ball.webp", strip_caption=True)
    save_crop(mp_raw, (mp_x2b, mp_y, mp_w, mp_h), (120, 115), "snail_front.webp", strip_caption=True)

    # 11. Multi-layer Foreground & Riverbed Rocks Sheet
    fr_raw = Image.open(latest_match("raw_v35_fg_rocks_sheet_*.jpg"))
    fr_w, fr_h = fr_raw.size
    fr_y = find_clean_split(fr_raw, "y", 0.50)
    fr_xt = find_clean_split(fr_raw, "x", 0.50, (0, fr_y))
    fr_xb = find_clean_split(fr_raw, "x", 0.50, (fr_y, fr_h))

    save_crop(fr_raw, (0, 0, fr_xt, fr_y), (260, 220), "rock_fg_left.webp")
    save_crop(fr_raw, (fr_xt, 0, fr_w, fr_y), (260, 220), "rock_fg_right.webp")
    save_crop(fr_raw, (0, fr_y, fr_xb, fr_h), (230, 170), "rock_mid_ledge.webp")
    save_crop(fr_raw, (fr_xb, fr_y, fr_w, fr_h), (180, 140), "rock_fg_submerged.webp")

    # Now build both back & front moss masks + unified 3-state upward-surface topgrid
    build_hardscape_moss_assets(hs_rgba)

    total = 0
    for p in sorted(OUT_DIR.rglob("*")):
        if p.is_file():
            sz = p.stat().st_size
            total += sz
            print(f"  {p.relative_to(OUT_DIR)}: {sz / 1024:.1f} KB")
    print(f"Total public/critical assets size: {total / 1024:.1f} KB")


if __name__ == "__main__":
    main()
