<!-- The banner is redrawn every day by scripts/build.mjs. -->
<p align="center">
  <picture><source media="(max-width: 600px)" srcset="assets/banner-phone.svg?v=fabe20c0"><img src="assets/banner.svg?v=18d2903b" width="100%" alt="Zachary Stubbs. I build close to the hardware. A photo of a graphics chip, drawn in coral, apricot and sky dots, has eight blocks marked, one for each project below, and each glows brighter the more I've contributed to it. Under it, a bar for every day shows how much I contributed."></picture>
</p>

<p align="center">
  I'm an electrical and computer engineering student at Texas A&amp;M.<br>
  Most of my projects sit close to the hardware: firmware, Linux sandboxes, small networks of Raspberry Pis.<br>
  Lately most of my time has gone into <a href="https://github.com/ZacharySF/kitty">rika!</a>, a desktop workspace for students.
</p>

<p align="center">
  <a href="#projects"><b>Projects</b></a> ·
  <a href="#what-i-use">What I use</a> ·
  <a href="mailto:Zachary.sf.stubbs@gmail.com">Email</a> ·
  <a href="https://linkedin.com/in/zsfs">LinkedIn</a>
</p>

## Projects

<table>
  <tr>
    <td width="50%" valign="top"><a href="https://github.com/nunera/cleanroom"><img src="assets/shots/cleanroom-controlroom.jpg" width="100%" alt="cleanroom's control room during a ransomware incident, with a request to isolate a machine waiting for approval."></a><br><b><a href="https://github.com/nunera/cleanroom">cleanroom.</a></b> An operating system for investigating a break-in. AI agents do the work, and can read the evidence but not change it: all 15 attempts to wipe it were blocked.<br><br><sub>Team project at HackUTD 2026; I worked on the OS core. Rust and Nix. <a href="https://youtu.be/mHiA2bX0uxg">Demo video</a></sub></td>
    <td width="50%" valign="top"><a href="https://github.com/ZacharySF/misaos"><img src="assets/shots/misaos-boot.jpg" width="100%" alt="A MisaOS machine starting: the kernel finds its disks, misa-handoff verifies the system's manifest, and the first services come up, each marked OK."></a><br><b><a href="https://github.com/ZacharySF/misaos">MisaOS.</a></b> Runs apps made for Debian or Void on NixOS, each sealed in its own copy of the system it expects. It's a prototype, so far in test VMs.<br><br><sub>Co-author. Rust, bubblewrap and Dinit.</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><a href="https://github.com/ZacharySF/nixos-config"><img src="assets/cards/nixos-config.svg" width="100%" alt="One flake builds two hosts. A solid band joins each host to the drive whose UUID it expects, and the lines that cross to the wrong drive are marked refused."></a><br><b><a href="https://github.com/ZacharySF/nixos-config">nixos-config.</a></b> My whole laptop in one flake. Switching to the wrong one of its two installs once left it in emergency mode, so now every switch <a href="https://github.com/ZacharySF/nixos-config/blob/master/modules/system/boot.nix#L4-L22">checks the disks first</a>.<br><br><sub>Solo. Nix and QML, with Niri and Quickshell.</sub></td>
    <td width="50%" valign="top"><a href="https://github.com/nunera/Determine"><img src="assets/shots/determine-glasses.jpg" width="100%" alt="The Determine prototype: amber sports glasses with a distance sensor and its electronics on the frame."></a><br><b><a href="https://github.com/nunera/Determine">Determine.</a></b> Glasses that warn a cane user about obstacles at head height, through their phone. They work on the bench. Blind and low-vision users haven't tried them yet.<br><br><sub>Co-author, HackTX 2026. ESP32-C3 firmware in C and C++, Kotlin and Swift apps.</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><a href="https://github.com/ZacharySF/Orion-Mesh"><img src="assets/cards/orion-mesh.svg" width="100%" alt="A drone and a ground station share the air: a row of dots for the control messages above a thick band of video. Below, the plan of the experiment: 45 runs, from 0 to 15 Mbps of video."></a><br><b><a href="https://github.com/ZacharySF/Orion-Mesh">Orion Mesh.</a></b> How late do small control messages get when video shares the radio? Two Raspberry Pis, one playing a drone, measured it, and I'm writing the paper.<br><br><sub>Research project. ROS 2, BATMAN-adv, Python and Nix.</sub></td>
    <td width="50%" valign="top"><a href="https://github.com/nunera/ginseng"><img src="assets/shots/ginseng-risk.jpg" width="100%" alt="Ginseng's risk surface: how likely a shortfall is for each amount of cash held back and each day, from 2,048 simulated futures."></a><br><b><a href="https://github.com/nunera/ginseng">Ginseng.</a></b> How much cash to hold back when your income is uneven, worked out from thousands of possible futures.<br><br><sub>Co-author, HackRice 16. Python and Svelte.</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><a href="https://github.com/ZacharySF/ichor"><img src="assets/shots/ichor-synth.jpg" width="100%" alt="Ichor in a browser tab: two oscillators, a filter, an envelope and a two-octave keyboard, with amber controls on black."></a><br><b><a href="https://github.com/ZacharySF/ichor">Ichor.</a></b> A synthesizer in a browser tab, with knobs that can move by themselves. Send someone the link and you're both playing it.<br><br><sub>Co-author. Svelte 5, Tone.js and Cloudflare Workers. <a href="https://ichor.songseeker.cc/">Play it</a></sub></td>
    <td width="50%" valign="top"><a href="https://github.com/ZacharySF/kitty"><img src="assets/shots/rika-brain.jpg" width="100%" alt="The Brain view in rika!: a brain made of thousands of glowing threads, one point for everything in the workspace."></a><br><b><a href="https://github.com/ZacharySF/kitty">rika!</a></b> A desktop workspace for students, stored on your own computer: notes, documents, planning, study tools and a terminal. The Brain draws it all as one 3D map.<br><br><sub>Solo. Svelte 5, Python, Rust and Tauri. <a href="https://github.com/ZacharySF/rika/releases/latest">Download for Linux</a></sub></td>
  </tr>
</table>

## What I use

<table>
  <tr><td><b>Languages</b></td><td>C++, C, Rust, Python, TypeScript, Swift</td></tr>
  <tr><td><b>Embedded</b></td><td>ESP32, FreeRTOS, PlatformIO, Raspberry Pi</td></tr>
  <tr><td><b>Systems</b></td><td>Linux, NixOS, bubblewrap, dinit, Docker</td></tr>
  <tr><td><b>Networks</b></td><td>ROS 2, CycloneDDS, BATMAN-adv, UDP</td></tr>
  <tr><td><b>Apps</b></td><td>Svelte, Tone.js, Cloudflare, Tauri</td></tr>
</table>

<sub>The chip in the wide banner is NVIDIA's GF110, from <a href="https://commons.wikimedia.org/wiki/File:NVIDIA@40nm@Fermi@GF110@GeForce_GTX_580@UA10B338_1041A1_N2Y540.000_GF110-375-A1_Stack-DSC06286-DSC06300_-_ZS-PMax_(27494257234).jpg">a photo by Fritzchens Fritz</a> (CC0). It's redrawn every day from my contributions. The banners on my other projects are drawn by <a href="art/">art/</a> too.</sub>
