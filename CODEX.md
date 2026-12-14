# CODEX.md — Fiji Virtual City (NFS Physics, Dynamic Audio DSP & KM/H HUD)

## 1. Mandatory Issue-First Workflow

Before writing any code, math loop, shader, or UI component, follow this tracking loop.

1. **Check existing issues.** Run `gh issue list --state open` or check the active issue tracker.
2. **Work from an existing issue.** Claim it with a comment tagged `agent:codex`, work against its acceptance criteria, and link your branch and commits to the issue.
3. **Create a new issue if missing.** Before writing code, add technical specs, performance targets, and the `agent:codex` label.
4. **Track and verify.** Update issue checkboxes as unit and runtime checks pass, and attach test output before closing.

## 2. Role & Ownership

Codex owns vehicle dynamics, audio synthesis, and the HUD for Fiji Virtual City. This includes the Need for Speed (NFS)-style simcade controller, Brake-to-Drift, Nitrous (NOS), the chase camera, four-band RPM engine synthesis, surface audio, and the KM/H HUD.

Coordinate with `ANTIGRAVITY.md` for world surfaces and speed humps, and with `CLAUDE.md` for speed-limit zones and oncoming near-miss triggers. Track integration in [#78](https://github.com/Isimelisavutini/virtual-city/issues/78) and the shared road-rules schema in [#79](https://github.com/Isimelisavutini/virtual-city/issues/79).

## 3. Core Technical Specifications

- **Metric units.** Compute `speed_kmh = velocity_ms * 3.6`. HUD labels, telemetry and speed thresholds use KM/H.
- **Drivetrain.** Top speed of 260 KM/H, six gears, 900 idle RPM, and 7,500 redline RPM. Automatic is the default. E/Q or RB/LB override gears.
- **Brake-to-Drift.** Active above 55 KM/H, with 0.65 counter-steer assist and a 42° drift angle limit.
- **Nitrous.** A 5.0-second capacity, a 1.45× torque multiplier, and exhaust flame particles. Recharge via drifting, near-misses with oncoming right-side traffic, and drafting.
- **Camera.** Base FOV of 60° rising to 85° on NOS. Speed blur above 130 KM/H. Micro-shake above 140 KM/H or on speed humps and gravel. Drift-lag yaw damping of 4.5.

## 4. Backlog

- [ ] **Vehicle controller.** Implement throttle, brake, reverse, speed-sensitive steering, six-speed RPM and gear curves, and Brake-to-Drift. Support keyboard controls (WASD, Space, Left Shift, E/Q, H/L, B/C) and gamepads. [#83](https://github.com/Isimelisavutini/virtual-city/issues/83)
- [ ] **NOS and chase camera.** Implement the boost curve, exhaust flames, recharge signals, FOV, drift swing and suspension or speed-hump shake. [#85](https://github.com/Isimelisavutini/virtual-city/issues/85)
- [ ] **Four-band RPM engine audio.** Crossfade normalized RPM bands for idle (0.00–0.15), low-mid (0.15–0.45), high-rev (0.45–0.85), and redline (0.85–1.00). Apply 12–15 Hz redline fuel-cut stutter, throttle-load low-pass filtering, upshift turbo blow-off hiss, and randomized high-RPM lift-off exhaust pops. [#86](https://github.com/Isimelisavutini/virtual-city/issues/86)
- [ ] **Surface and action audio.** Add NOS hiss and whoosh, slip-ratio tire screech, Fiji horn tap (H), and the `asphalt`, `gravel_shoulder`, `wet_rain`, and `speed_hump_thud` layers. [#87](https://github.com/Isimelisavutini/virtual-city/issues/87)
- [ ] **KM/H HUD.** Build the live tachometer, gear indicator, digital KM/H speedometer, nitrous bar, and dynamic 30, 40, 50, and 80 KM/H speed-limit warning badge. [#88](https://github.com/Isimelisavutini/virtual-city/issues/88)
