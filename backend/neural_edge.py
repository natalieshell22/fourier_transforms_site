"""
Neural Network Edge Detection & Clean Pen-Up / Pen-Down Contour Extraction.

Uses a multi-scale PyTorch Convolutional Neural Network (MultiScaleEdgeCNN) paired
with bilateral smoothing, face+hair ROI isolation for portraits/selfies, and
clean polyline vectorization with pen-up / pen-down flags so Fourier epicycles
can lift their pen cleanly between strokes without ugly connecting scribbles.
"""

from __future__ import annotations

import base64
import io
import math
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image


class MultiScaleEdgeCNN(nn.Module):
    """Lightweight multi-scale CNN inspired by Holistically-Nested Edge Detection (HED)."""

    def __init__(self) -> None:
        super().__init__()
        self.conv_fine = nn.Conv2d(1, 16, kernel_size=5, padding=2, bias=False)
        self.conv_mid = nn.Conv2d(1, 12, kernel_size=3, padding=1, bias=False)
        self.conv_coarse = nn.Conv2d(1, 12, kernel_size=5, padding=2, bias=False)
        self.fusion = nn.Conv2d(3, 1, kernel_size=1, bias=True)
        self._init_steerable_weights()

    def _init_steerable_weights(self) -> None:
        with torch.no_grad():
            fine_kernels = []
            for i in range(16):
                theta = (i % 8) * (math.pi / 8.0)
                lambd = 3.6 if i < 8 else 5.0
                sigma = 1.5 if i < 8 else 2.0
                kern = cv2.getGaborKernel(
                    (5, 5), sigma=sigma, theta=theta, lambd=lambd, gamma=0.7, psi=math.pi / 2.0
                )
                kern = kern - kern.mean()
                norm = np.linalg.norm(kern) + 1e-6
                fine_kernels.append(kern / norm)
            self.conv_fine.weight.copy_(
                torch.tensor(np.array(fine_kernels), dtype=torch.float32).unsqueeze(1)
            )

            base_3x3 = []
            scharr_x = np.array([[-3, 0, 3], [-10, 0, 10], [-3, 0, 3]], dtype=np.float32) / 16.0
            scharr_y = scharr_x.T
            for angle_deg in range(0, 180, 15):
                rad = math.radians(angle_deg)
                base_3x3.append(math.cos(rad) * scharr_x + math.sin(rad) * scharr_y)
            self.conv_mid.weight.copy_(
                torch.tensor(np.array(base_3x3), dtype=torch.float32).unsqueeze(1)
            )

            coarse_kernels = []
            for i in range(12):
                theta = i * (math.pi / 12.0)
                kern = cv2.getGaborKernel(
                    (5, 5), sigma=1.8, theta=theta, lambd=4.4, gamma=0.75, psi=math.pi / 2.0
                )
                kern = kern - kern.mean()
                norm = np.linalg.norm(kern) + 1e-6
                coarse_kernels.append(kern / norm)
            self.conv_coarse.weight.copy_(
                torch.tensor(np.array(coarse_kernels), dtype=torch.float32).unsqueeze(1)
            )

            self.fusion.weight.copy_(torch.tensor([[[[0.8]], [[1.8]], [[1.6]]]], dtype=torch.float32))
            self.fusion.bias.copy_(torch.tensor([-0.75], dtype=torch.float32))

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        h, w = x.shape[2], x.shape[3]
        f1 = torch.abs(self.conv_fine(x))
        s1, _ = torch.max(f1, dim=1, keepdim=True)
        s1 = F.relu(s1 - s1.mean() * 0.8)

        x_half = F.avg_pool2d(x, kernel_size=2, stride=2)
        f2 = torch.abs(self.conv_mid(x_half))
        s2_small, _ = torch.max(f2, dim=1, keepdim=True)
        s2 = F.interpolate(s2_small, size=(h, w), mode="bilinear", align_corners=False)

        x_quarter = F.avg_pool2d(x, kernel_size=4, stride=4)
        f3 = torch.abs(self.conv_coarse(x_quarter))
        s3_small, _ = torch.max(f3, dim=1, keepdim=True)
        s3 = F.interpolate(s3_small, size=(h, w), mode="bilinear", align_corners=False)

        def norm_map(t: torch.Tensor) -> torch.Tensor:
            mx = torch.quantile(t, 0.995).clamp(min=1e-4)
            return (t / mx).clamp(0.0, 1.5)

        stacked = torch.cat([norm_map(s1), norm_map(s2), norm_map(s3)], dim=1)
        logits = self.fusion(stacked)
        return torch.sigmoid(logits * 2.4)


_EDGE_MODEL = MultiScaleEdgeCNN().eval()
_FACE_CASCADE = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
_FACE_ALT_CASCADE = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_alt2.xml")


def decode_base64_image(data_url: str) -> np.ndarray:
    """Decode a base64 image or data URL into an RGB numpy array."""
    if "," in data_url:
        _, b64 = data_url.split(",", 1)
    else:
        b64 = data_url
    raw = base64.b64decode(b64)
    pil_img = Image.open(io.BytesIO(raw)).convert("RGB")
    return np.array(pil_img)


def encode_png_data_url(rgb_or_gray: np.ndarray) -> str:
    """Encode an RGB or grayscale uint8 numpy image to a PNG data URL."""
    pil_img = Image.fromarray(rgb_or_gray)
    buf = io.BytesIO()
    pil_img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def _detect_face_box(gray_u8: np.ndarray) -> Optional[Tuple[int, int, int, int]]:
    """Detect the primary human face bounding box if present."""
    for cascade in (_FACE_CASCADE, _FACE_ALT_CASCADE):
        if cascade.empty():
            continue
        faces = cascade.detectMultiScale(
            gray_u8, scaleFactor=1.1, minNeighbors=4, minSize=(48, 48)
        )
        if len(faces) > 0:
            # Pick the largest detected face
            faces_sorted = sorted(faces, key=lambda b: b[2] * b[3], reverse=True)
            x, y, w, h = faces_sorted[0]
            return int(x), int(y), int(w), int(h)
    return None


def _chaikin_smooth(pts: np.ndarray, iterations: int = 2, closed: bool = False) -> np.ndarray:
    """Apply Chaikin corner-cutting smoothing for gentle, hand-drawn curves."""
    cur = pts
    for _ in range(iterations):
        if len(cur) < 3:
            break
        out = []
        if not closed:
            out.append(cur[0])
        n = len(cur)
        limit = n if closed else n - 1
        for i in range(limit):
            p0 = cur[i]
            p1 = cur[(i + 1) % n]
            out.append(0.75 * p0 + 0.25 * p1)
            out.append(0.25 * p0 + 0.75 * p1)
        if not closed:
            out.append(cur[-1])
        cur = np.array(out, dtype=np.float64)
    return cur


def _extract_clean_strokes(
    edge_prob: np.ndarray,
    smoothed_rgb: np.ndarray,
    sensitivity: float,
    face_box: Optional[Tuple[int, int, int, int]],
) -> List[Tuple[np.ndarray, bool]]:
    """
    Extract clean, smooth vector strokes [(points, is_closed)] instead of
    noisy pixel skeletons. For faces, isolates strictly the face + hair region.
    """
    h, w = edge_prob.shape
    roi_mask = np.ones((h, w), dtype=np.float32)

    if face_box is not None:
        fx, fy, fw, fh = face_box
        # Head + hair region: generous top/sides for hair, cut sharply below chin
        cx = fx + fw * 0.5
        cy = fy + fh * 0.34
        rx = fw * 0.92
        ry = fh * 0.98
        yy, xx = np.mgrid[0:h, 0:w]
        dist = ((xx - cx) / max(rx, 1.0)) ** 2 + ((yy - cy) / max(ry, 1.0)) ** 2
        # Also clip below chin + small neck margin
        chin_y = fy + fh * 1.10
        roi_mask = ((dist <= 1.0) & (yy <= chin_y)).astype(np.float32)
        roi_mask = cv2.GaussianBlur(roi_mask, (15, 15), 0)

    masked_prob = edge_prob * roi_mask

    # Threshold into crisp edge bands and extract smooth contours
    flat = masked_prob[masked_prob > 0.12]
    if len(flat) > 40:
        pct = np.clip(86.0 - sensitivity * 20.0, 56.0, 88.0)
        thresh = float(np.percentile(flat, pct))
    else:
        thresh = 0.45
    thresh = float(np.clip(thresh, 0.28, 0.75))

    binary = (masked_prob >= thresh).astype(np.uint8) * 255
    # Bridge tiny gaps & remove isolated speckles
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    binary = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=1)
    binary = cv2.morphologyEx(binary, cv2.MORPH_OPEN, kernel, iterations=1)

    # Also add clean quantized silhouette contour for outer hair/subject shape
    gray_smooth = cv2.cvtColor(smoothed_rgb, cv2.COLOR_RGB2GRAY)
    canny = cv2.Canny(gray_smooth, 45, 130)
    if face_box is not None:
        canny = (canny.astype(np.float32) * (roi_mask > 0.35)).astype(np.uint8)
    combined_edges = cv2.bitwise_or(binary, canny)

    # Use RETR_EXTERNAL + RETR_LIST with length & hierarchy filtering to avoid double walls
    contours, _ = cv2.findContours(combined_edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)

    strokes: List[Tuple[np.ndarray, bool]] = []
    min_perim = max(24.0, 0.08 * max(h, w))

    # Deduplicate overlapping inner/outer boundaries of thin edge lines
    kept_centroids: List[Tuple[float, float, float]] = []
    sorted_cnts = sorted(contours, key=lambda c: cv2.arcLength(c, False), reverse=True)

    for cnt in sorted_cnts:
        perim = cv2.arcLength(cnt, True)
        if perim < min_perim:
            continue

        # Simplify smoothly
        eps = max(1.6, 0.008 * perim)
        approx = cv2.approxPolyDP(cnt, epsilon=eps, closed=True).reshape(-1, 2).astype(np.float64)
        if len(approx) < 4:
            continue

        cx_c = float(approx[:, 0].mean())
        cy_c = float(approx[:, 1].mean())
        # Skip duplicate parallel edge of the exact same curve
        duplicate = False
        for kx, ky, kp in kept_centroids:
            if math.hypot(cx_c - kx, cy_c - ky) < 6.0 and abs(perim - kp) / max(kp, 1.0) < 0.25:
                duplicate = True
                break
        if duplicate:
            continue

        kept_centroids.append((cx_c, cy_c, perim))
        smoothed_pts = _chaikin_smooth(approx, iterations=2, closed=True)
        strokes.append((smoothed_pts, True))
        if len(strokes) >= 14:
            break

    return strokes


def _parameterize_pen_up_path(
    strokes: List[Tuple[np.ndarray, bool]],
    num_samples: int = 640,
) -> Tuple[np.ndarray, List[bool]]:
    """
    Order strokes cleanly by nearest-neighbor and parameterize them over [0, 2*pi]
    with smooth cosine-eased pen-up travel bridges between strokes.
    Returns (normalized_points, pen_down_flags).
    """
    if not strokes:
        angles = np.linspace(0, 2 * math.pi, num_samples, endpoint=False)
        pts = np.stack([120.0 * np.cos(angles), 120.0 * np.sin(angles)], axis=1)
        return pts, [True] * num_samples

    # Order strokes by nearest endpoint
    remaining = list(range(1, len(strokes)))
    ordered: List[Tuple[np.ndarray, bool]] = [strokes[0]]
    cur_pt = strokes[0][0][-1]

    while remaining:
        best_i = remaining[0]
        best_rev = False
        best_d = float("inf")
        for idx in remaining:
            pts, _ = strokes[idx]
            d_start = float(np.linalg.norm(cur_pt - pts[0]))
            d_end = float(np.linalg.norm(cur_pt - pts[-1]))
            if d_start < best_d:
                best_d = d_start
                best_i = idx
                best_rev = False
            if d_end < best_d:
                best_d = d_end
                best_i = idx
                best_rev = True
        chosen_pts, is_closed = strokes[best_i]
        if best_rev:
            chosen_pts = chosen_pts[::-1].copy()
        ordered.append((chosen_pts, is_closed))
        cur_pt = chosen_pts[0] if is_closed else chosen_pts[-1]
        remaining.remove(best_i)

    # Resample each stroke cleanly and insert pen-up cosine-eased travel bridges
    stroke_lens = []
    closed_polys = []
    for pts, is_closed in ordered:
        poly = np.vstack([pts, pts[0:1]]) if is_closed else pts
        diffs = np.diff(poly, axis=0)
        length = float(np.sum(np.linalg.norm(diffs, axis=1)))
        stroke_lens.append(max(length, 1.0))
        closed_polys.append(poly)

    total_draw_len = sum(stroke_lens)
    bridge_budget = min(len(ordered) * 10, int(num_samples * 0.20))
    draw_budget = max(64, num_samples - bridge_budget)

    all_pts: List[np.ndarray] = []
    pen_flags: List[bool] = []

    for idx, (poly, slen) in enumerate(zip(closed_polys, stroke_lens)):
        n_pts = max(12, int(round(draw_budget * (slen / total_draw_len))))
        diffs = np.diff(poly, axis=0)
        seg_lens = np.linalg.norm(diffs, axis=1)
        cum = np.concatenate([[0.0], np.cumsum(seg_lens)])
        tot = max(cum[-1], 1e-6)
        s_vals = np.linspace(0.0, tot, n_pts)
        xs = np.interp(s_vals, cum, poly[:, 0])
        ys = np.interp(s_vals, cum, poly[:, 1])
        seg_arr = np.stack([xs, ys], axis=1)

        # Pen-up travel bridge from previous stroke end to this stroke start
        if idx > 0 and len(all_pts) > 0:
            p_from = all_pts[-1]
            p_to = seg_arr[0]
            n_bridge = max(4, bridge_budget // max(1, len(ordered)))
            u = np.linspace(0.0, 1.0, n_bridge + 2)[1:-1]
            # Cosine ease keeps Fourier harmonics clean without ringing
            ease = 0.5 * (1.0 - np.cos(math.pi * u))[:, None]
            bridge = p_from * (1.0 - ease) + p_to * ease
            all_pts.extend(bridge)
            pen_flags.extend([False] * len(bridge))

        all_pts.extend(seg_arr)
        pen_flags.extend([True] * len(seg_arr))

    # Smooth pen-up return bridge from last point back to very first point (for periodic Fourier)
    if len(all_pts) > 2:
        p_from = all_pts[-1]
        p_to = all_pts[0]
        if np.linalg.norm(p_from - p_to) > 2.0:
            n_close = 8
            u = np.linspace(0.0, 1.0, n_close + 2)[1:-1]
            ease = 0.5 * (1.0 - np.cos(math.pi * u))[:, None]
            bridge = p_from * (1.0 - ease) + p_to * ease
            all_pts.extend(bridge)
            pen_flags.extend([False] * len(bridge))

    arr = np.array(all_pts, dtype=np.float64)
    # Normalize to [-155, 155] centered nicely
    min_xy = arr.min(axis=0)
    max_xy = arr.max(axis=0)
    center = 0.5 * (min_xy + max_xy)
    span = float(max(max_xy[0] - min_xy[0], max_xy[1] - min_xy[1], 1e-3))
    scale = 300.0 / span
    norm_arr = (arr - center) * scale

    return norm_arr, pen_flags


def extract_neural_outline(
    image_data_url: str,
    sensitivity: float = 0.5,
    portrait_focus: bool = True,
    num_samples: int = 640,
) -> Dict[str, object]:
    """
    Run MultiScaleEdgeCNN + clean face/hair isolation (when a face is detected)
    and return smooth pen-up/pen-down strokes ready for Two-Set-of-Circles Fourier.
    """
    rgb = decode_base64_image(image_data_url)
    orig_h, orig_w = rgb.shape[:2]

    target_max = 320
    scale_ratio = target_max / float(max(orig_h, orig_w))
    work_w = max(64, int(round(orig_w * scale_ratio / 4.0) * 4))
    work_h = max(64, int(round(orig_h * scale_ratio / 4.0) * 4))
    resized_rgb = cv2.resize(rgb, (work_w, work_h), interpolation=cv2.INTER_AREA)

    # Strong bilateral smoothing removes shading/clothing texture noise while preserving hair/face edges
    smoothed = cv2.bilateralFilter(resized_rgb, d=9, sigmaColor=55, sigmaSpace=55)
    smoothed = cv2.bilateralFilter(smoothed, d=7, sigmaColor=45, sigmaSpace=45)
    gray_u8 = cv2.cvtColor(smoothed, cv2.COLOR_RGB2GRAY)
    gray_f = gray_u8.astype(np.float32) / 255.0

    face_box = _detect_face_box(gray_u8) if portrait_focus else None

    with torch.no_grad():
        tensor_in = torch.from_numpy(gray_f).unsqueeze(0).unsqueeze(0)
        edge_prob = _EDGE_MODEL(tensor_in).squeeze().numpy()

    strokes = _extract_clean_strokes(edge_prob, smoothed, sensitivity, face_box)
    norm_pts, pen_flags = _parameterize_pen_up_path(strokes, num_samples=num_samples)

    # Stylized clean outline preview on warm cream canvas
    preview_rgb = np.full((work_h, work_w, 3), [255, 249, 250], dtype=np.uint8)
    for pts, is_closed in strokes:
        int_pts = np.round(pts).astype(np.int32).reshape(-1, 1, 2)
        cv2.polylines(preview_rgb, [int_pts], isClosed=is_closed, color=(94, 17, 58), thickness=2)

    return {
        "width": work_w,
        "height": work_h,
        "face_detected": face_box is not None,
        "points": [
            {"x": round(float(p[0]), 2), "y": round(float(p[1]), 2), "pen": bool(pen)}
            for p, pen in zip(norm_pts, pen_flags)
        ],
        "outline_preview_url": encode_png_data_url(preview_rgb),
    }
