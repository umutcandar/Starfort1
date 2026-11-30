# STARFORT battle asset contract

The renderer uses existing 2.5D sprites and the shipped Sarvenik GLB. Palette variants are not new geometry. Mage and archer remain disabled in the model registry until their actual rigged files pass visual QA.

## Original character direction
- Sarvenik: forged steel, muted bronze, practical blue-black cloth; sword and shield.
- Liyersa: linen and dark blue layered robes, copper clasps, compact crystal staff, no oversized glow.
- Nemikay: forest leather and steel arm guards, practical recurve bow, asymmetric quiver.
- Zırhlı Gözcü: enemy iron helmet, dark wine cloth, battered oval shield; never use allied insignia.
- Bazalt Golem: layered basalt plates, restrained moss and cracks.
- Kadim Çan Titanı: bronze bell-shaped armor with a heavy hammer.
- Kızıl Lord: soot-black steel and burnt crimson sash.
- Tutulma Hükümdarı: slate and violet cloth, narrow crown silhouette.
- Göklerin Titanı: pale weathered stone and bronze, broad silhouette.

## Delivery
Each hero GLB must have grounded origin, Y up, +Z forward, embedded textures, named idle/attack/guard/walk/hit/defeat actions. Keep mobile assets modest (target 40–70k triangles, 1–2K textures, no unneeded studio objects). Enable a class only after model is committed and checked on a real mobile/browser render. The updated Blender source includes three extra actions; the existing binary has not yet been regenerated.
