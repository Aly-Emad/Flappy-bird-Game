# 📐 Understanding `drawRoundedRect`

## What Does It Do?

It draws a **rectangle with rounded corners** on an HTML `<canvas>` element.
The "rounding" at each corner is done by drawing a **small curve** (quadratic bezier curve) instead of a sharp 90° angle.

---

## 🗺️ Visual Map of the Path

Imagine a rectangle. The function traces its outline like this, starting at the **top-left** and going **clockwise**:

```
        (x+r, y)         (x+w-r, y)
            ●────────────────●
           ╱                  ╲          ← quadraticCurveTo curves the corners
  (x, y+r)●                    ●(x+w, y+r)
          |                    |
          |                    |
(x, y+h-r)●                    ●(x+w, y+h-r)
           ╲                  ╱
            ●────────────────●
        (x+r, y+h)       (x+w-r, y+h)
```

- **Straight lines** connect the flat parts of each side.
- **`quadraticCurveTo`** handles each corner curve.
- `r` = corner radius (how "round" the corners are).

---

## 🔍 Step-by-Step Breakdown

```js
ctx.moveTo(x + r, y);
```
> ▶ Start drawing from the **top side**, slightly inward from the top-left corner (we skip the corner itself so we can curve it).

---

```js
ctx.lineTo(x + w - r, y);
```
> ➡ Draw a straight line along the **top edge**, stopping before the top-right corner.

---

```js
ctx.quadraticCurveTo(x + w, y, x + w, y + r);
```
> 🔄 Curve around the **top-right corner**.
> - Control point: `(x+w, y)` — the actual corner tip (not drawn, just used to pull the curve).
> - End point: `(x+w, y+r)` — where we land on the right side.

---

```js
ctx.lineTo(x + w, y + h - r);
```
> ⬇ Draw straight down the **right edge**, stopping before the bottom-right corner.

---

```js
ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
```
> 🔄 Curve around the **bottom-right corner**.

---

```js
ctx.lineTo(x + r, y + h);
```
> ⬅ Draw straight along the **bottom edge**.

---

```js
ctx.quadraticCurveTo(x, y + h, x, y + h - r);
```
> 🔄 Curve around the **bottom-left corner**.

---

```js
ctx.lineTo(x, y + r);
```
> ⬆ Draw straight up the **left edge**.

---

```js
ctx.quadraticCurveTo(x, y, x + r, y);
```
> 🔄 Curve around the **top-left corner**, back to where we started.

---

```js
ctx.closePath();
ctx.fill();
```
> ✅ Close and fill the shape with blue.

---

## ✂️ The Simpler Alternative

You're right — this is a lot of code for what it does!

Modern browsers support **`ctx.roundRect()`** which does all of this in **one line**:

```js
function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.fillStyle = "blue";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r); // ← all the manual steps above, in one call
  ctx.fill();
}
```

> ⚠️ **Browser Support**: `roundRect` works in all modern browsers (Chrome 99+, Firefox 112+, Safari 15.4+).
> If you need to support very old browsers, the manual version is the safer fallback.

---

## 🆚 Summary Comparison

| Approach | Lines of code | Readability | Browser support |
|---|---|---|---|
| Manual `quadraticCurveTo` | ~12 lines | Hard to read | All browsers |
| `ctx.roundRect()` | 1 line | Very clear | Modern browsers only |

The manual version is basically doing **by hand** what `roundRect` does internally.
