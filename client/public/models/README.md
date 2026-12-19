# GOLA BAARI — 3D Humanoid Assets Folder

Drop your rigged **humanoid `.glb`** model here so `GOLA BAARI` automatically upgrades from the procedural fallback rig to a **real skeletal `AnimationMixer` character**:

```
client/public/models/
  character.glb   <-- Required: rigged humanoid mesh + embedded OR separate animation clips
```

## Recommended Free Sources
1. **Mixamo** (`https://www.mixamo.com`) — Best option for clean humanoid rig + free in-place animations.
2. **Ready Player Me** (`https://readyplayer.me`) — Realistic/stylized human avatars compatible with Mixamo bones.
3. **Sketchfab** (CC-BY `.glb` rigged winter characters).

## Required Bone Names (auto-detected)
The loader automatically searches for the right-hand bone (for attaching the snowball) in this order:
- `mixamorigRightHand`
- `RightHand`
- `hand_r` / `Hand_R` / `right_hand`

## Required Animation Clip Names (Mixamo export — check **"In Place"**!)
Embed these clips inside `character.glb` (e.g., via Blender NLA tracks → Export glTF 2.0 `.glb`):
- `Idle`
- `Walk` (Walking Forward)
- `WalkBackward`
- `Run`
- `Sprint`
- `StrafeLeft`
- `StrafeRight`
- `Jump`
- `Fall`
- `Land`
- `Aim` (or `AimIdle`)
- `Throw` (Right-hand grenade/overhand throw — release fires at ~44% clip time)

Until `character.glb` is placed in this folder, the game automatically uses the existing procedural `AnimeCharacter.jsx` rig so nothing breaks.
